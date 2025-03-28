import { useState, useEffect, useRef, use } from "react";
import SatelliteSelector from "./components/SatelliteSelector";
import ObserverSelector from "./components/ObserverSelector";
import SatelliteInfo from "./components/SatelliteInfo";
import SatellitePasses from "./components/SatellitePasses";
import SatelliteNextPasses from "./components/SatelliteNextPasses";
import SerialPortControl from "./components/SerialPortControl";
import AntennaTrackingMode from "./components/AntennaTrackingMode";
import ManualTrackingMode from "./components/ManualTrackingMode";
import AntennaPosition from "./components/AntennaPosition";
import NavBar from "./components/NavBar";
import TabsSidebar from "./components/TabSideBar";
import TopNavBar from "./components/TopNavBar";

function App() {
    // State untuk UI
    const [currentTime, setCurrentTime] = useState(formatUTC(new Date()));
    const [selectedObserver, setSelectedObserver] = useState("Jakarta");
    const [ports, setPorts] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [activeTab, setActiveTab] = useState(null); // null = tidak ada tab yang aktif (sidebar tersembunyi)

    // State untuk posisi antena (hanya diupdate saat ada data baru)
    const [currentAzimuth, setCurrentAzimuth] = useState("N/A");
    const [currentElevation, setCurrentElevation] = useState("N/A");
    const [preparedAzimuth, setPreparedAzimuth] = useState("N/A");
    const [preparedElevation, setPreparedElevation] = useState("N/A");

    // State untuk mode kontrol (manual/otomatis)
    const [trackingMode, setTrackingMode] = useState("auto"); // 'auto' atau 'manual'
    const [manualAzimuth, setManualAzimuth] = useState(0);
    const [manualElevation, setManualElevation] = useState(0);
    const [commandSent, setCommandSent] = useState("N/A");

    // State untuk pass satelit terhadap observer
    const [passes, setPasses] = useState([]);
    const [nextPass, setNextPass] = useState(null);
    const [timeToAOS, setTimeToAOS] = useState("");
    const [timeToLOS, setTimeToLOS] = useState("");
    const [isInRange, setIsInRange] = useState(false);
    const [preparedPass, setPreparedPass] = useState(false);
    const [epochTLEDate, setEpochTLEDate] = useState("");

    const [satellites, setSatellites] = useState([]);
    const [tleSources, setTLESources] = useState([]);
    const [newTLESource, setNewTLESource] = useState({ name: "", url: "" });
    const [editTLESource, setEditTLESource] = useState(null);
    const [selectedTLESource, setSelectedTLESource] = useState("");
    const [selectedSatellite, setSelectedSatellite] = useState("LAPAN-A3");
    const [isLoading, setIsLoading] = useState(true); // Tambah state untuk loading
    const [tleUpdateTrigger, setTleUpdateTrigger] = useState(0);

    const [observers, setObservers] = useState([]);
    const [newObserver, setNewObserver] = useState({
        name: "",
        latitude: "",
        longitude: "",
        altitude: "",
    });
    const [editObserver, setEditObserver] = useState(null);
    const [notification, setNotification] = useState(null);

    // useRef untuk menyimpan data tanpa menyebabkan re-render
    const satellitePositionRef = useRef(null);
    const selectedPortRef = useRef("");

    // Fungsi untuk memformat waktu UTC
    function formatUTC(date) {
        return date.toISOString().replace("T", " ").replace("Z", "").split(".")[0] + " UTC";
    }

    // **Format selisih waktu ke `h m s`**
    const formatTimeDifference = (diffMs) => {
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
        const seconds = Math.floor((diffMs / 1000) % 60);
        return `${hours}h ${minutes}m ${seconds}s`;
    };

    // Fungsi untuk memuat sumber TLE
    const loadTLESources = async () => {
        try {
            const sourceList = await window.electronAPI.getTLESources();
            setTLESources(sourceList || []);
            if (sourceList?.length > 0 && !selectedTLESource) {
                setSelectedTLESource(sourceList[0].name);
                loadSatellitesFromSource(sourceList[0].name);
            }
        } catch (err) {
            console.error("Error loading TLE sources:", err);
        }
    };

    const handleAddTLESource = async () => {
        const tleSource = {
            name: newTLESource.name,
            url: newTLESource.url,
        };
        if (!tleSource.name || !tleSource.url) {
            alert("Source Name and URL must be filled!");
            return;
        }
        try {
            const result = await window.electronAPI.saveTLESource(tleSource.name, tleSource.url);
            if (!result.success) {
                alert("Failed to add TLE source.");
                return;
            }
            setNewTLESource({ name: "", url: "" });
            const updatedSources = await window.electronAPI.getTLESources();
            setTLESources(updatedSources); // Hanya perbarui tleSources
            setNotification("TLE Source has been created");
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error adding TLE source:", err);
            alert("Failed to add TLE source: " + err.message);
        }
    };

    const handleEditTLESource = (source) => {
        setEditTLESource(source);
        setNewTLESource({
            name: source.name,
            url: source.url,
        });
    };

    const handleUpdateTLESource = async () => {
        if (!editTLESource) return;
        const updatedTLESource = {
            name: newTLESource.name,
            url: newTLESource.url,
        };
        if (!updatedTLESource.name || !updatedTLESource.url) {
            alert("Source Name and URL must be filled!");
            return;
        }
        try {
            // Gunakan editTLESource untuk mengedit sumber yang sudah ada
            const result = await window.electronAPI.editTLESource(
                editTLESource.name,
                updatedTLESource.url
            );
            if (!result.success) {
                alert("Failed to update TLE source.");
                return;
            }
            setEditTLESource(null);
            setNewTLESource({ name: "", url: "" });
            await loadTLESources();
            await loadSatellitesFromSource(updatedTLESource.name);
            setNotification("TLE Source has been updated");
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error updating TLE source:", err);
            alert("Failed to update TLE source: " + err.message);
        }
    };

    const handleDeleteTLESource = async (name) => {
        try {
            const result = await window.electronAPI.deleteTLESource(name);
            if (!result.success) {
                alert("Failed to delete TLE source.");
                return;
            }
            await loadTLESources();
            if (selectedTLESource === name) {
                setSelectedTLESource("");
                setSatellites([]);
            }
            setNotification("TLE Source has been deleted");
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error deleting TLE source:", err);
            alert("Failed to delete TLE source: " + err.message);
        }
    };

    // Fungsi untuk menginisialisasi TLE sources
    const initializeTLEData = async () => {
        try {
            const result = await window.electronAPI.initializeTLESources();
            if (result.success) {
                console.log("CELESTRAK data initialized successfully", result);
                await loadTLESources(); // Muat ulang sumber setelah inisialisasi
            } else {
                console.error("Failed to initialize CELESTRAK:", result.error);
            }
        } catch (err) {
            console.error("Error initializing TLE sources:", err);
        }
    };

    const loadSatellitesFromSource = async (sourceName) => {
        try {
            console.log("loadSatellitesFromSource called with source:", sourceName);
            const satelliteList = await window.electronAPI.readTLEFromSource(sourceName);
            console.log("Raw data from readTLEFromSource:", satelliteList);
            if (!satelliteList || satelliteList.length === 0 || satelliteList.error) {
                console.log("No valid satellites found for source:", sourceName);
                setSatellites([]);
                setNotification(`No satellites found in ${sourceName}`);
                setTimeout(() => setNotification(null), 3000);
                return;
            }
            const satelliteNames = satelliteList.map((sat) => sat.name);
            console.log("Extracted satellite names:", satelliteNames);
            setSatellites(satelliteNames); // Pastikan ini memperbarui state
            console.log("State satellites set to:", satelliteNames);
            setNotification(`Satellites loaded from ${sourceName}`);
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error in loadSatellitesFromSource:", err);
            setSatellites([]);
            setNotification(`Failed to load satellites: ${err.message}`);
            setTimeout(() => setNotification(null), 3000);
        }
    };

    const loadObservers = async () => {
        try {
            const observerList = await window.electronAPI.getObservers();
            observerList.sort((a, b) => a.name.localeCompare(b.name));
            setObservers(observerList);
            if (observerList.length > 0 && !selectedObserver) {
                setSelectedObserver(observerList[0].name);
            }
        } catch (err) {
            console.error("Error loading observers:", err);
        }
    };

    const handleAddObserver = async () => {
        const observer = {
            name: newObserver.name,
            latitude: parseFloat(newObserver.latitude),
            longitude: parseFloat(newObserver.longitude),
            altitude: parseFloat(newObserver.altitude),
        };
        if (
            !observer.name ||
            isNaN(observer.latitude) ||
            isNaN(observer.longitude) ||
            isNaN(observer.altitude)
        ) {
            alert("All fields must be filled with valid data!");
            return;
        }
        try {
            const result = await window.electronAPI.addObserver(observer);
            if (result.error) {
                alert(result.error);
                return;
            }
            setNewObserver({ name: "", latitude: "", longitude: "", altitude: "" });
            loadObservers();
            setNotification("Observer has been created");
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error adding observer:", err);
            alert("Failed to add observer. Please try again.");
        }
    };

    const handleEditObserver = (observer) => {
        setEditObserver(observer);
        setNewObserver({
            name: observer.name,
            latitude: observer.latitude.toString(),
            longitude: observer.longitude.toString(),
            altitude: observer.altitude.toString(),
        });
    };

    const handleUpdateObserver = async () => {
        if (!editObserver) return;
        const updatedObserver = {
            name: newObserver.name,
            latitude: parseFloat(newObserver.latitude),
            longitude: parseFloat(newObserver.longitude),
            altitude: parseFloat(newObserver.altitude),
        };
        if (
            isNaN(updatedObserver.latitude) ||
            isNaN(updatedObserver.longitude) ||
            isNaN(updatedObserver.altitude)
        ) {
            alert("Data must be valid!");
            return;
        }
        try {
            const result = await window.electronAPI.updateObserver(
                editObserver.name,
                updatedObserver
            );
            if (result.error) {
                alert(result.error);
                return;
            }
            setEditObserver(null);
            setNewObserver({ name: "", latitude: "", longitude: "", altitude: "" });
            loadObservers();
            setNotification("Observer has been updated");
            setTimeout(() => setNotification(null), 3000);
        } catch (err) {
            console.error("Error updating observer:", err);
            alert("Failed to update observer. Please try again.");
        }
    };

    const handleDeleteObserver = async (name) => {
        try {
            const result = await window.electronAPI.deleteObserver(name);
            if (result.error) {
                alert(result.error);
                return;
            }
            loadObservers();
            if (selectedObserver === name) {
                setSelectedObserver("");
            }
        } catch (err) {
            console.error("Error deleting observer:", err);
            alert("Failed to delete observer. Please try again.");
        }
    };

    const fetchSatellitePositionForObserver = async () => {
        if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
        try {
            const position = await window.electronAPI.getSatellitePositionForObserver(
                selectedSatellite,
                selectedObserver,
                selectedTLESource
            );
            if (position.error) {
                setErrorMessage(`Error fetching satellite position: ${position.error}`);
            } else {
                satellitePositionRef.current = position;
                console.log("Updated satellite position:", position); // Tambahkan log
            }
        } catch (error) {
            setErrorMessage(`Error fetching satellite position: ${error.message}`);
        }
    };

    const fetchSatellitePassesForObserver = async () => {
        if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
        try {
            const now = new Date();
            const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 1 hari ke depan
            const passes = await window.electronAPI.getSatellitePassesForObserver(
                selectedSatellite,
                selectedObserver,
                selectedTLESource,
                now.toISOString(), // Default startTime
                endTime.toISOString() // Default endTime
            );
            if (passes.error) {
                setErrorMessage(`Error fetching satellite passes: ${passes.error}`);
            } else {
                setPasses(passes);
                console.log("Updated satellite passes:", passes);
            }
        } catch (error) {
            setErrorMessage(`Error fetching satellite passes: ${error.message}`);
        }
    };

    const fetchEpochTLEDate = async () => {
        if (!selectedTLESource || !selectedSatellite) return;
        try {
            const epochTLEDate = await window.electronAPI.getEpochTLEDate(
                selectedSatellite,
                selectedTLESource
            );
            if (epochTLEDate.error) {
                setErrorMessage(`Error fetching epoch TLE date: ${epochTLEDate.error}`);
            } else {
                setEpochTLEDate(epochTLEDate);
            }
        } catch (error) {
            setErrorMessage(`Error fetching epoch TLE date: ${error.message}`);
        }
    };

    // Ambil daftar serial port yang tersedia
    const fetchSerialPorts = async () => {
        try {
            const availablePorts = await window.electronAPI.getSerialPorts();
            setPorts(availablePorts);

            // Hanya set selectedPort jika belum ada nilai
            if (!selectedPortRef.current && availablePorts.length > 0) {
                selectedPortRef.current = availablePorts[0].path;
            }
        } catch (error) {
            setErrorMessage(`Error fetching serial ports: ${error.message}`);
        }
    };

    // Fungsi untuk mengirim command berdasarkan mode kontrol
    // 🔄 Kirim command otomatis dalam AUTO mode
    const sendCommandAuto = async () => {
        if (!isConnected || trackingMode !== "auto") return;

        console.log("📡 [AUTO] Checking isInRange:", isInRange);

        if (!isInRange) {
            console.log("🚫 [AUTO] Command not sent: Out of range");
            return;
        }
        if (!satellitePositionRef.current) return;

        const azimuth = Math.round(satellitePositionRef.current.azimuth);
        const elevation = Math.round(satellitePositionRef.current.elevation);

        if (elevation < 0 || elevation > 90) return; // Hindari nilai tidak valid

        const command = `AZ${azimuth}EL${elevation}`;

        try {
            console.log("🚀 [AUTO] Sending Command:", command);
            await window.electronAPI.sendCommand(command);
        } catch (error) {
            setErrorMessage(`Error sending auto command: ${error.message}`);
        }
    };

    // 🔄 Kirim command dalam MANUAL mode
    const sendCommandManual = async () => {
        if (!isConnected || trackingMode !== "manual") return;

        console.log("📡 [MANUAL] Sending manual command...");

        const azimuth = Math.round(manualAzimuth);
        const elevation = Math.round(manualElevation);

        if (elevation < 0 || elevation > 90) return; // Hindari nilai tidak valid

        const command = `AZ${azimuth}EL${elevation}`;

        try {
            console.log("🚀 [MANUAL] Sending Command:", command);
            await window.electronAPI.sendCommand(command);
            setCommandSent(`✅ AZ${azimuth} EL${elevation} C2`);
        } catch (error) {
            setCommandSent("❌ Error sending command");
            setErrorMessage(`Error sending manual command: ${error.message}`);
        }
    };

    // Gunakan useEffect untuk memanggil fetchSerialPorts saat mount
    // Inisialisasi aplikasi
    useEffect(() => {
        const initializeApp = async () => {
            setIsLoading(true);
            await window.electronAPI.initializeTLESources();
            await fetchSerialPorts(); // Ambil daftar port serial
            await loadTLESources(); // Memuat TLE sources dan satelit
            await loadObservers(); // Anda perlu mendefinisikan fungsi ini
            setIsLoading(false);
        };
        initializeApp();
    }, []);

    // Update data satelit saat ada perubahan
    useEffect(() => {
        if (!isLoading) {
            fetchSatellitePositionForObserver();
            fetchSatellitePassesForObserver();
            fetchEpochTLEDate();
        }
    }, [selectedSatellite, selectedObserver, selectedTLESource, isLoading, tleUpdateTrigger]);

    useEffect(() => {
        if (!isConnected) {
            setCurrentAzimuth("N/A");
            setCurrentElevation("N/A");
        }
    }, [isConnected]);

    useEffect(() => {
        if (trackingMode === "auto") {
            console.log(
                "🔄 Switching from MANUAL to AUTO: Resetting manual azimuth and elevation to 0."
            );

            // Reset manual values
            setManualAzimuth(0);
            setManualElevation(0);
            setCommandSent("N/A");

            if (nextPass) {
                const now = new Date();
                const aosTime = new Date(nextPass.riseTime);
                const timeToAOS = aosTime - now; // Selisih waktu dalam milidetik

                console.log(`⏳ Time to next AOS: ${timeToAOS / 60000} minutes`);

                if (timeToAOS <= 300000 && timeToAOS > 0) {
                    // Hanya aktifkan auto tracking 5 menit sebelum AOS
                    console.log("📡 Preparing antenna for next pass...");
                    const { riseAz, riseEl } = nextPass;

                    setPreparedPass(true);
                    setPreparedAzimuth(Math.round(riseAz));
                    setPreparedElevation(Math.round(riseEl));

                    // Kirim command auto tracking hanya jika dalam mode auto
                    sendCommandAuto();
                } else {
                    if (isInRange) {
                        console.log(
                            "Satellite is in range, but next pass is still too far, waiting..."
                        );
                    } else {
                        console.log("🛑 Satellite is out of range, waiting...");
                    }
                    setPreparedPass(false);
                    setPreparedAzimuth("N/A");
                    setPreparedElevation("N/A");
                }
            }

            // Hitung ulang apakah masih dalam jangkauan satelit
            if (satellitePositionRef.current) {
                const elevation = satellitePositionRef.current.elevation;
                setIsInRange(elevation > 0);
            }
        } else if (trackingMode === "manual") {
            console.log("🛑 Switching to MANUAL mode: Stopping auto tracking.");

            // Matikan auto tracking sepenuhnya
            setPreparedPass(false);
            setPreparedAzimuth("N/A");
            setPreparedElevation("N/A");

            // Cegah auto-tracking ketika observer berubah dalam mode manual
            setNextPass(null);
        }
    }, [trackingMode]);

    useEffect(() => {
        if (!isInRange) {
            console.log("🚫 Satellite is out of range. Resetting tracking.");

            // Pastikan nilai aman sebelum reset
            if (!nextPass) {
                setPreparedPass(false);
                setPreparedAzimuth(0); // Default 0° untuk menghindari NaN
                setPreparedElevation(0);
            }
        } else {
            console.log("✅ Satellite is in range.");
        }
    }, [isInRange, nextPass]);

    // Gunakan useEffect untuk memanggil fetchSatellitePassesForObserver saat satelit atau observer berubah atau saat di luar jangkauan
    useEffect(() => {
        if (!isInRange || selectedSatellite || selectedObserver) {
            fetchSatellitePassesForObserver();
        }

        // Pastikan trackingMode == "auto" sebelum mengubah posisi antena
        if (!isInRange && isConnected && trackingMode === "auto") {
            window.electronAPI
                .sendCommand("AZ0EL0")
                .then(() => {
                    console.log("📡 Antenna parked at AZ: 0 EL: 0");
                })
                .catch((error) => {
                    setErrorMessage(`⚠️ Error parking antenna: ${error.message}`);
                });
        }
    }, [selectedSatellite, selectedObserver, isInRange, trackingMode]);

    // Ambil next pass terdekat
    useEffect(() => {
        if (!passes || passes.length === 0) {
            setNextPass(null);
            setTimeToAOS("N/A");
            setTimeToLOS("N/A");
            setIsInRange(false);
            return;
        }

        const now = new Date(currentTime);
        const futurePasses = passes.filter((pass) => new Date(pass.setTime) > now);

        if (futurePasses.length > 0) {
            const closestPass = futurePasses[0];

            // Reset flag preparedPass jika nextPass berubah
            if (!nextPass || nextPass.riseTime !== closestPass.riseTime) {
                setPreparedPass(false);
            }
            setNextPass(closestPass);

            const aosTime = new Date(closestPass.riseTime);
            const losTime = new Date(closestPass.setTime);

            // Hitung selisih waktu hingga AOS dan LOS
            const aosDiff = aosTime - now;
            const losDiff = losTime - now;

            setTimeToAOS(aosDiff > 0 ? formatTimeDifference(aosDiff) : "Now");
            setTimeToLOS(losDiff > 0 ? formatTimeDifference(losDiff) : "Now");

            // Cek apakah dalam rentang waktu komunikasi
            const isNowInRange = now >= aosTime && now <= losTime;
            setIsInRange(isNowInRange);

            // Kirim perintah persiapan antena jika dalam waktu 5 menit sebelum AOS
            if (
                isConnected &&
                trackingMode === "auto" &&
                aosDiff <= 300000 &&
                aosDiff > 0 &&
                !preparedPass
            ) {
                const { riseAz, riseEl } = closestPass;
                console.log(closestPass);
                const command = `AZ${Math.round(riseAz)}EL${Math.round(riseEl)}`;

                window.electronAPI
                    .sendCommand(command)
                    .then(() => {
                        console.log(
                            "📡 Antenna prepared for next pass at AZ:",
                            riseAz,
                            " EL:",
                            riseEl
                        );
                        setPreparedPass(true);
                        setPreparedAzimuth(Math.round(riseAz));
                        setPreparedElevation(Math.round(riseEl));
                    })
                    .catch((error) => {
                        setErrorMessage(`⚠️ Error preparing antenna: ${error.message}`);
                    });
            }

            // Reset preparedPass jika dalam range
            if (isNowInRange) {
                setPreparedPass(false);
            }
        } else {
            setNextPass(null);
            setIsInRange(false);
        }
    }, [passes, currentTime, isConnected, nextPass, preparedPass, trackingMode]);

    useEffect(() => {
        if (isConnected && trackingMode === "auto" && preparedPass) {
            const command = `AZ${Math.round(preparedAzimuth)}EL${Math.round(preparedElevation)}`;
            console.log("🔄 Auto Tracking Active: Sending prepared pass command", command);
            window.electronAPI.sendCommand(command).catch((error) => {
                setErrorMessage(`⚠️ Error switching to auto mode: ${error.message}`);
            });
        } else if (trackingMode === "manual") {
            console.log("🛑 Auto tracking stopped: System is now in manual mode.");
        }
    }, [trackingMode, preparedPass, isConnected, preparedAzimuth, preparedElevation]);

    // Gunakan useEffect untuk menangani update waktu dan posisi satelit
    useEffect(() => {
        fetchSatellitePositionForObserver();
        fetchEpochTLEDate();
        const interval = setInterval(() => {
            setCurrentTime(formatUTC(new Date())); // Update waktu setiap detik
            fetchSatellitePositionForObserver(); // Perbarui posisi satelit

            if (isConnected) {
                // 🔄 Jika mode auto dan dalam jangkauan, kirim perintah otomatis
                if (trackingMode === "auto" && isInRange) {
                    sendCommandAuto();
                }

                // 🔄 Kirim perintah "C2" untuk mendapatkan data aktual dari antena
                window.electronAPI.sendCommand("C2").catch((error) => {
                    setErrorMessage(`⚠️ Error requesting actual data: ${error.message}`);
                });
            }
        }, 1000); // Jalankan setiap detik

        // ✅ Daftarkan event listener untuk Serial Data
        const handleSerialData = (data) => {
            console.log("📡 Received Serial Data:", data);
            if (data.azimuth !== undefined) {
                setCurrentAzimuth(data.azimuth);
            }
            if (data.elevation !== undefined) {
                setCurrentElevation(data.elevation);
            }
        };

        if (isConnected) {
            window.electronAPI.onSerialData(handleSerialData);
        }

        return () => {
            clearInterval(interval); // ❌ Hapus interval saat efek dihentikan
            if (isConnected) {
                window.electronAPI.removeSerialDataListener(); // ✅ Hapus listener saat koneksi terputus
            }
        };
    }, [isConnected, selectedSatellite, selectedObserver, trackingMode, isInRange]);

    return (
        <div className="min-h-screen flex flex-col pb-16">
            {/* <button
        className={`fixed top-10 btn btn-sm border-black-300 z-50 rotate-270 origin-bottom-right transition-all duration-300 ease-in-out ${isSidebarOpen ? "right-64" : "right-0"}`}
        onClick={toggleSidebar}
      >
        <span>Satellite Pass</span>
      </button> */}

            {/* Sidebar */}
            {/* <Sidebar isOpen={isSidebarOpen} onClose={toggleSidebar} /> */}

            <TopNavBar
                currentTime={currentTime}
                timeToAOS={timeToAOS}
                timeToLOS={timeToLOS}
                selectedObserver={selectedObserver}
                selectedSatellite={selectedSatellite}
                trackingMode={trackingMode}
                setTrackingMode={setTrackingMode}
                epochTLE={epochTLEDate}
                activeTab={activeTab}
                tleSources={tleSources}
                selectedTLESource={selectedTLESource}
                setSelectedTLESource={setSelectedTLESource}
                satellites={satellites}
                setSelectedSatellite={setSelectedSatellite}
                loadSatellitesFromSource={loadSatellitesFromSource}
                fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                setEpochTLEDate={setEpochTLEDate}
            />
            <TabsSidebar
                passes={passes}
                selectedSatellite={selectedSatellite}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                ports={ports}
                selectedPortRef={selectedPortRef}
                isConnected={isConnected}
                setIsConnected={setIsConnected}
                isConnecting={isConnecting}
                setIsConnecting={setIsConnecting}
                setErrorMessage={setErrorMessage}
                observers={observers}
                selectedObserver={selectedObserver}
                setSelectedObserver={setSelectedObserver}
                tleSources={tleSources}
                selectedTLESource={selectedTLESource}
                setSelectedTLESource={setSelectedTLESource}
                satellites={satellites}
                setSatellites={setSatellites}
                loadSatellitesFromSource={loadSatellitesFromSource}
                setSelectedSatellite={setSelectedSatellite}
                epochTLEDate={epochTLEDate}
                fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                setEpochTLEDate={setEpochTLEDate}
            />
            {/* Konten Utama */}
            <div className="container mx-auto p-6 flex-grow">
                {/* Header */}
                <div className="text-center mb-6">
                    <h1 className="text-4xl font-bold">Satellite Tracker</h1>
                    <h2 className="text-xl mt-2">Current Time: {currentTime}</h2>
                </div>

                {/* Pilihan Satellite dan Observer */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <label className="label font-semibold">Select Satellite:</label>
                            <SatelliteSelector
                                satellites={satellites}
                                selectedSatellite={selectedSatellite}
                                setSelectedSatellite={setSelectedSatellite}
                            />
                        </div>
                    </div>
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <label className="label font-semibold">Select Observer:</label>
                            <ObserverSelector
                                selectedObserver={selectedObserver}
                                setSelectedObserver={setSelectedObserver}
                            />
                        </div>
                    </div>
                </div>

                {/* Informasi Satelit */}
                <div className="mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            {satellitePositionRef.current ? (
                                <SatelliteInfo satellitePosition={satellitePositionRef.current} />
                            ) : (
                                <p>Loading...</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Next Passes dan List Passes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <SatelliteNextPasses
                                nextPass={nextPass}
                                timeToAOS={timeToAOS}
                                timeToLOS={timeToLOS}
                                isInRange={isInRange}
                            />
                        </div>
                    </div>
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            {errorMessage && <p className="text-error">{errorMessage}</p>}
                            {/* <SatellitePasses passes={passes} /> */}
                        </div>
                    </div>
                </div>

                {/* Koneksi Serial Port */}
                <div className="mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <SerialPortControl
                                isConnected={isConnected}
                                setIsConnected={setIsConnected}
                                isConnecting={isConnecting}
                                setIsConnecting={setIsConnecting}
                                ports={ports}
                                setPorts={setPorts}
                                selectedPortRef={selectedPortRef}
                                setErrorMessage={setErrorMessage}
                            />
                        </div>
                    </div>
                </div>

                {/* Antenna Tracking & Manual Tracking Mode */}
                <div className="mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <AntennaTrackingMode
                                trackingMode={trackingMode}
                                setTrackingMode={setTrackingMode}
                            />
                            {trackingMode === "manual" && (
                                <ManualTrackingMode
                                    manualAzimuth={manualAzimuth}
                                    setManualAzimuth={setManualAzimuth}
                                    manualElevation={manualElevation}
                                    setManualElevation={setManualElevation}
                                    sendCommand={sendCommandManual}
                                    isConnected={isConnected}
                                    setCommandSent={setCommandSent}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {/* Antenna Position */}
                <div className="mb-6">
                    <div className="card bg-base-100 shadow-xl">
                        <div className="card-body">
                            <AntennaPosition
                                currentAzimuth={currentAzimuth}
                                currentElevation={currentElevation}
                                trackingMode={trackingMode}
                                satellitePositionRef={satellitePositionRef}
                                manualAzimuth={manualAzimuth}
                                manualElevation={manualElevation}
                                isConnected={isConnected}
                                preparedPass={preparedPass}
                                preparedAzimuth={preparedAzimuth}
                                preparedElevation={preparedElevation}
                                isInRange={isInRange}
                                commandSent={trackingMode === "manual" ? commandSent : null}
                            />
                            {errorMessage && <p className="text-error mt-4">⚠️ {errorMessage}</p>}
                        </div>
                    </div>
                </div>
            </div>
            {/* <BottomNav /> */}
            {/* Navbar Fixed di Bawah */}
            <NavBar
                currentAzimuth={currentAzimuth}
                currentElevation={currentElevation}
                trackingMode={trackingMode}
                satellitePositionRef={satellitePositionRef}
                manualAzimuth={manualAzimuth}
                manualElevation={manualElevation}
                isConnected={isConnected}
                preparedPass={preparedPass}
                preparedAzimuth={preparedAzimuth}
                preparedElevation={preparedElevation}
                isInRange={isInRange}
                commandSent={commandSent}
                satellitePosition={satellitePositionRef.current}
                nextPass={nextPass}
                timeToAOS={timeToAOS}
                timeToLOS={timeToLOS}
                selectedObserver={selectedObserver}
                setSelectedObserver={setSelectedObserver}
                selectedSatellite={selectedSatellite}
                setSelectedSatellite={setSelectedSatellite}
                observers={observers}
                newObserver={newObserver}
                setNewObserver={setNewObserver}
                editObserver={editObserver}
                setEditObserver={setEditObserver}
                handleAddObserver={handleAddObserver}
                handleUpdateObserver={handleUpdateObserver}
                handleEditObserver={handleEditObserver}
                handleDeleteObserver={handleDeleteObserver}
                satellites={satellites}
                tleSources={tleSources}
                newTLESource={newTLESource}
                setNewTLESource={setNewTLESource}
                editTLESource={editTLESource}
                setEditTLESource={setEditTLESource}
                selectedTLESource={selectedTLESource}
                setSelectedTLESource={setSelectedTLESource}
                handleAddTLESource={handleAddTLESource}
                handleUpdateTLESource={handleUpdateTLESource}
                handleEditTLESource={handleEditTLESource}
                handleDeleteTLESource={handleDeleteTLESource}
                loadSatellitesFromSource={loadSatellitesFromSource}
                notification={notification}
                epochTLEDate={epochTLEDate}
                ports={ports}
                selectedPortRef={selectedPortRef}
                setIsConnected={setIsConnected}
                isConnecting={isConnecting}
                setIsConnecting={setIsConnecting}
                setErrorMessage={setErrorMessage}
                setTrackingMode={setTrackingMode}
                sendCommandManual={sendCommandManual}
                setCommandSent={setCommandSent}
                setManualAzimuth={setManualAzimuth}
                setManualElevation={setManualElevation}
                setNotification={setNotification}
                setEpochTLEDate={setEpochTLEDate}
                fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                setTleUpdateTrigger={setTleUpdateTrigger}
            />
        </div>
    );
}

export default App;
