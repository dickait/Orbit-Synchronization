import { useState, useEffect, useRef } from "react";
import NavBar from "./components/NavBar";
import TabsSidebar from "./components/TabSideBar";
import TopNavBar from "./components/TopNavBar";
import WorldWindSetup from "./components/WorldWindSetup";
import LicenseManager from "./components/LicenseManager";

function App() {
    // State untuk UI
    const [currentTime, setCurrentTime] = useState(formatUTC(new Date()));
    const [selectedObserver, setSelectedObserver] = useState(null);
    const [ports, setPorts] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [activeTab, setActiveTab] = useState(null);
    const [baudRate, setBaudRate] = useState(9600); // Tambahkan state untuk baud rate

    // State untuk posisi antena
    const [currentAzimuth, setCurrentAzimuth] = useState("N/A");
    const [currentElevation, setCurrentElevation] = useState("N/A");
    const [preparedAzimuth, setPreparedAzimuth] = useState("N/A");
    const [preparedElevation, setPreparedElevation] = useState("N/A");

    // State untuk mode kontrol
    const [trackingMode, setTrackingMode] = useState("auto");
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
    const [orbitPositions, setOrbitPositions] = useState([]);

    const [satellites, setSatellites] = useState([]);
    const [tleSources, setTLESources] = useState([]);
    const [newTLESource, setNewTLESource] = useState({ name: "", url: "" });
    const [editTLESource, setEditTLESource] = useState(null);
    const [selectedTLESource, setSelectedTLESource] = useState("");
    const [selectedSatellite, setSelectedSatellite] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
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

    // Tambahkan state untuk melacak waktu update TLE terakhir
    const lastTLEUpdateRef = useRef(null);

    // useRef untuk menyimpan data tanpa menyebabkan re-render
    const satellitePositionRef = useRef(null);
    const selectedPortRef = useRef("");
    const worldWindRef = useRef(null);
    const [lastActivity, setLastActivity] = useState(Date.now());

    // Tambahkan state untuk toggle tab
    const [showTabs, setShowTabs] = useState(false);

    // State untuk license info
    const [licenseInfo, setLicenseInfo] = useState(null);

    const handleToggleTabs = () => {
        setShowTabs((prev) => {
            console.log("showTabs akan menjadi:", !prev);
            return !prev;
        });
    };

    // Fungsi untuk center ke observer
    const centerToObserver = () => {
        if (worldWindRef.current && worldWindRef.current.getWorldWindow) {
            const wwd = worldWindRef.current.getWorldWindow();
            if (wwd) {
                const selectedObserverData = observers.find((obs) => obs.name === selectedObserver);
                const longitude = selectedObserverData ? selectedObserverData.longitude : 118;
                wwd.navigator.range = 23700000;
                wwd.goTo(new WorldWind.Location(1, longitude));
                wwd.redraw();
                console.log(`View centered to observer at location: (1, ${longitude})`);
            } else {
                console.warn("WorldWind instance not available.");
            }
        } else {
            console.warn("WorldWind ref not available.");
        }
    };

    // Fungsi untuk reset WorldWind
    const resetWorldWind = () => {
        if (worldWindRef.current && worldWindRef.current.resetWorldWind) {
            console.log("Restarting WorldWind instance...");
            worldWindRef.current.resetWorldWind();
        } else {
            console.warn("WorldWind reset method not available.");
        }
    };

    // Fungsi untuk memperbarui waktu aktivitas terakhir
    const updateLastActivity = () => {
        setLastActivity(Date.now());
    };

    // Fungsi untuk memformat waktu UTC
    function formatUTC(date) {
        return date.toISOString().replace("T", " ").replace("Z", "").split(".")[0] + " UTC";
    }

    // Format selisih waktu ke `h m s`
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
            setTLESources(updatedSources);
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

    const initializeTLEData = async () => {
        try {
            const result = await window.electronAPI.initializeTLESources();
            if (result.success) {
                console.log("CELESTRAK data initialized successfully", result);
                await loadTLESources();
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
            setSatellites(satelliteNames);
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
                // console.log("Updated satellite position:", position);
            }
        } catch (error) {
            setErrorMessage(`Error fetching satellite position: ${error.message}`);
        }
    };

    const fetchSatelliteOrbitPositionsForObserver = async () => {
        if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
        try {
            const now = new Date();
            const positions = await window.electronAPI.getSatelliteOrbitPositionsForObserver(
                selectedSatellite,
                selectedObserver,
                selectedTLESource,
                now.toISOString()
            );
            if (positions.error) {
                setErrorMessage(`Error fetching orbit positions: ${positions.error}`);
            } else {
                setOrbitPositions(positions);
                console.log("Updated orbit positions:", positions);
            }
        } catch (error) {
            setErrorMessage(`Error fetching orbit positions: ${error.message}`);
        }
    };

    const fetchSatellitePassesForObserver = async () => {
        if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
        try {
            const now = new Date();
            const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
            const passes = await window.electronAPI.getSatellitePassesForObserver(
                selectedSatellite,
                selectedObserver,
                selectedTLESource,
                now.toISOString(),
                endTime.toISOString()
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

    // Fungsi untuk memeriksa apakah satelit telah melewati titik terakhir orbit path
    const checkOrbitPathCompletion = () => {
        if (!orbitPositions.length || !satellitePositionRef.current) return false;

        // Ambil waktu dari titik terakhir orbit path
        const lastOrbitPoint = orbitPositions[orbitPositions.length - 1];
        const lastOrbitTime = new Date(lastOrbitPoint.time);

        // Waktu saat ini
        const now = new Date();

        // Jika waktu saat ini melebihi waktu titik terakhir, orbit path perlu diperbarui
        return now >= lastOrbitTime;
    };

    // Fungsi untuk memperbarui orbit path
    const updateOrbitPath = async () => {
        if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
        try {
            const now = new Date();
            const positions = await window.electronAPI.getSatelliteOrbitPositionsForObserver(
                selectedSatellite,
                selectedObserver,
                selectedTLESource,
                now.toISOString()
            );
            if (positions.error) {
                setErrorMessage(`Error fetching new orbit positions: ${positions.error}`);
            } else {
                setOrbitPositions(positions);
                console.log("Orbit path updated with new positions:", positions);
            }
        } catch (error) {
            setErrorMessage(`Error fetching new orbit positions: ${error.message}`);
        }
    };

    const fetchSerialPorts = async () => {
        try {
            const availablePorts = await window.electronAPI.getSerialPorts();
            setPorts(availablePorts);
            if (!selectedPortRef.current && availablePorts.length > 0) {
                selectedPortRef.current = availablePorts[0].path;
            }
        } catch (error) {
            setErrorMessage(`Error fetching serial ports: ${error.message}`);
        }
    };

    // State untuk menyimpan azimuth terakhir yang dikirim (untuk azimuth continuation)
    // Fitur ini mencegah antenna berputar 350° ketika satelit melewati 0°/360° boundary
    // Contoh: satelit dari AZ300° → AZ10°, akan dikirim AZ370° agar antenna lanjut putar
    const lastSentAzimuthRef = useRef(null);

    // Fungsi untuk menghitung azimuth continuation yang efisien
    const calculateEfficientAzimuth = (currentAz, lastAz) => {
        if (lastAz === null) {
            console.log(`🎯 [AZ-CALC] First azimuth: ${currentAz}°`);
            return currentAz;
        }

        // Jika perbedaan lebih dari 180°, kemungkinan melewati 0°/360°
        const normalizedLast = lastAz % 360;
        const diff = currentAz - normalizedLast;

        console.log(
            `🎯 [AZ-CALC] Current: ${currentAz}°, Last: ${lastAz}° (norm: ${normalizedLast}°), Diff: ${diff}°`
        );

        if (diff < -180) {
            // Satelit bergerak dari 359° ke 1°, lanjutkan ke 361° dst
            const efficient = lastAz + (360 + diff);
            console.log("🌅 [BOUNDARY-CROSSING] EAST CROSSING DETECTED!");
            console.log(
                `   Pattern: ${normalizedLast}° → ${currentAz}° (satellite moving West to East)`
            );
            console.log(`   Without continuation: antenna would rotate ${360 + diff}° backwards`);
            console.log(`   With continuation: antenna continues ${360 + diff}° forward`);
            console.log(
                `   Efficient command: AZ${efficient}° (saves ~${360 - Math.abs(diff)}° rotation)`
            );
            return efficient;
        } else if (diff > 180) {
            // Satelit bergerak dari 1° ke 359°, mundur ke -1° dst
            const efficient = lastAz - (360 - diff);
            console.log("🌇 [BOUNDARY-CROSSING] WEST CROSSING DETECTED!");
            console.log(
                `   Pattern: ${normalizedLast}° → ${currentAz}° (satellite moving East to West)`
            );
            console.log(`   Without continuation: antenna would rotate ${360 - diff}° forwards`);
            console.log(`   With continuation: antenna continues ${360 - diff}° backwards`);
            console.log(
                `   Efficient command: AZ${efficient}° (saves ~${360 - Math.abs(diff)}° rotation)`
            );
            return efficient;
        } else {
            // Gerakan normal, gunakan azimuth aktual
            console.log(`➡️ [AZ-CALC] Normal movement: ${currentAz}°`);
            return currentAz;
        }
    };

    // Fungsi untuk reset azimuth tracking (untuk manual control)
    const resetAzimuthTracking = () => {
        const previousValue = lastSentAzimuthRef.current;
        lastSentAzimuthRef.current = null;
        console.log("=".repeat(80));
        console.log("🔄 [AZIMUTH-RESET] Manual azimuth tracking reset");
        console.log(`   Previous tracking value: ${previousValue}°`);
        console.log(`   Continuation logic: DISABLED`);
        console.log(`   Next command will use direct azimuth values`);
        console.log("=".repeat(80));
        setNotification("Azimuth tracking reset successfully!");
        setTimeout(() => setNotification(null), 3000);
    };

    const sendCommandAuto = async () => {
        if (!isConnected || trackingMode !== "auto") return;
        if (!isInRange) {
            return;
        }
        if (!satellitePositionRef.current) return;

        const rawAzimuth = Math.round(satellitePositionRef.current.azimuth);
        const elevation = Math.round(satellitePositionRef.current.elevation);

        if (elevation < 0 || elevation > 90) return;

        // Hitung azimuth yang efisien berdasarkan posisi terakhir
        const efficientAzimuth = calculateEfficientAzimuth(rawAzimuth, lastSentAzimuthRef.current);

        // Print detailed command info to terminal
        console.log("─".repeat(60));
        console.log(`🚀 [AUTO-COMMAND] Satellite: ${selectedSatellite}`);
        console.log(`   Observer: ${selectedObserver}`);
        console.log(`   Raw Position: AZ ${rawAzimuth}° EL ${elevation}°`);
        console.log(`   Command Sent: AZ${efficientAzimuth}EL${elevation}`);
        if (efficientAzimuth !== rawAzimuth) {
            console.log(`   � CONTINUATION APPLIED: ${rawAzimuth}° → ${efficientAzimuth}°`);
            console.log(
                `   ✅ Rotation saved: ${Math.abs(rawAzimuth - (efficientAzimuth % 360))}°`
            );
        } else {
            console.log(`   ➡️ Direct azimuth used (no continuation needed)`);
        }
        console.log(`   Time: ${new Date().toISOString().split("T")[1].split(".")[0]} UTC`);

        // Simpan azimuth yang akan dikirim
        lastSentAzimuthRef.current = efficientAzimuth;

        const command = `AZ${efficientAzimuth}EL${elevation}`;
        try {
            await window.electronAPI.sendCommand(command);
            console.log(`   Status: ✅ Command sent successfully`);
            console.log("─".repeat(60));
        } catch (error) {
            console.log(`   Status: ❌ Command failed: ${error.message}`);
            console.log("─".repeat(60));
            setErrorMessage(`Error sending auto command: ${error.message}`);
        }
    };

    const sendCommandManual = async () => {
        if (!isConnected || trackingMode !== "manual") return;

        const rawAzimuth = Math.round(manualAzimuth);
        const elevation = Math.round(manualElevation);

        if (elevation < 0 || elevation > 90) return;

        // Untuk manual mode, gunakan azimuth langsung atau efficient jika ada riwayat
        let finalAzimuth = rawAzimuth;
        let continuationApplied = false;

        if (lastSentAzimuthRef.current !== null) {
            // Jika perbedaan sangat besar (>180°), mungkin user ingin continuation
            const diff = Math.abs(rawAzimuth - (lastSentAzimuthRef.current % 360));
            if (diff > 180) {
                finalAzimuth = calculateEfficientAzimuth(rawAzimuth, lastSentAzimuthRef.current);
                continuationApplied = true;
            }
        }

        // Print detailed manual command info to terminal
        console.log("=".repeat(60));
        console.log(`🎮 [MANUAL-COMMAND] User Input`);
        console.log(`   Input Values: AZ ${rawAzimuth}° EL ${elevation}°`);
        console.log(`   Command Sent: AZ${finalAzimuth}EL${elevation}`);
        if (continuationApplied) {
            console.log(`   🔄 CONTINUATION APPLIED: ${rawAzimuth}° → ${finalAzimuth}°`);
            console.log(`   ✅ Efficient routing activated`);
        } else {
            console.log(`   ➡️ Direct values used`);
        }
        console.log(`   Time: ${new Date().toISOString().split("T")[1].split(".")[0]} UTC`);

        lastSentAzimuthRef.current = finalAzimuth;

        const command = `AZ${finalAzimuth}EL${elevation}`;
        try {
            await window.electronAPI.sendCommand(command);
            console.log(`   Status: ✅ Manual command sent successfully`);
            console.log("=".repeat(60));
            setCommandSent(`✅ AZ${finalAzimuth} EL${elevation} C2`);
        } catch (error) {
            console.log(`   Status: ❌ Manual command failed: ${error.message}`);
            console.log("=".repeat(60));
            setCommandSent("❌ Error sending command");
            setErrorMessage(`Error sending manual command: ${error.message}`);
        }
    };

    const speak = (text) => {
        {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = "en-US";
            utterance.rate = 1;
            window.speechSynthesis.speak(utterance);
        }
    };

    const passCountRef = useRef(0);
    const inRangeCountRef = useRef(0);
    const losCountRef = useRef(0);
    const preLosCountRef = useRef(0); // new counter

    // reset all counters whenever sat/observer/nextPass changes
    useEffect(() => {
        passCountRef.current = 0;
        inRangeCountRef.current = 0;
        losCountRef.current = 0;
        preLosCountRef.current = 0;

        // Reset azimuth tracking saat ganti satelit atau observer
        const previousAz = lastSentAzimuthRef.current;
        lastSentAzimuthRef.current = null;

        if (previousAz !== null) {
            console.log("🔄 [TRACKING-RESET] Context changed");
            console.log(`   Satellite: ${selectedSatellite || "None"}`);
            console.log(`   Observer: ${selectedObserver || "None"}`);
            console.log(`   Previous AZ tracking: ${previousAz}° → RESET`);
            console.log(`   Reason: Satellite/Observer/Pass changed`);
        }
    }, [selectedSatellite, selectedObserver, nextPass]);

    const formatTimeForTTS = (diffMs) => {
        const minutes = Math.floor(diffMs / (1000 * 60));
        const seconds = Math.floor((diffMs / 1000) % 60);
        let timeString = "";
        if (minutes > 0) {
            timeString += `${minutes} minute${minutes > 1 ? "s" : ""}`;
        }
        if (seconds > 0) {
            timeString += `${minutes > 0 ? " and " : ""}${seconds} second${seconds > 1 ? "s" : ""}`;
        }
        return timeString || "less than a second";
    };

    useEffect(() => {
        // Pre-pass ready (up to 3x)
        if (!isInRange) {
            if (preparedPass && passCountRef.current < 1) {
                window.speechSynthesis.cancel();
                speak(
                    `Pre-pass alert: Satellite ${selectedSatellite} will be in range in ${formatTimeForTTS(
                        new Date(nextPass.riseTime) - new Date(currentTime)
                    )} for ${selectedObserver}`
                );
                passCountRef.current += 1;
            }
        }

        // Satellite enters range (up to 3x)
        if (isInRange && inRangeCountRef.current < 1) {
            window.speechSynthesis.cancel();
            speak(`Satellite ${selectedSatellite} is now in range for ${selectedObserver}`);
            inRangeCountRef.current += 1;
        }

        // 1 minute before LOS (up to 3x)
        if (nextPass) {
            const msToLOS = new Date(nextPass.setTime) - new Date(currentTime);
            if (msToLOS <= 60_000 && msToLOS > 5_000 && preLosCountRef.current < 1) {
                window.speechSynthesis.cancel();
                speak(
                    `Satellite ${selectedSatellite} will lose line of sight in one minute for ${selectedObserver}`
                );
                preLosCountRef.current += 1;
            }
            if (msToLOS <= 1_000 && msToLOS > 0 && losCountRef.current < 1) {
                window.speechSynthesis.cancel();
                speak(
                    `Satellite ${selectedSatellite} has passed line of sight for ${selectedObserver}`
                );
            }
        }
    }, [preparedPass, isInRange, currentTime, nextPass, preparedAzimuth, preparedElevation]);

    // Fungsi handleUpdateTLE yang akan dipanggil
    const handleUpdateTLE = async () => {
        if (!selectedTLESource) {
            setNotification("Please select a TLE source to update.");
            setTimeout(() => setNotification(null), 3000);
            return;
        }
        const source = tleSources.find((s) => s.name === selectedTLESource);
        if (!source || !source.url) {
            setNotification(`No valid URL found for source: ${selectedTLESource}`);
            setTimeout(() => setNotification(null), 3000);
            return;
        }
        try {
            const result = await window.electronAPI.saveTLESource(source.name, source.url);
            if (result.success) {
                await loadSatellitesFromSource(selectedTLESource);
                setSelectedTLESource(selectedTLESource);
                const updatedSatellites = await window.electronAPI.readTLEFromSource(
                    selectedTLESource
                );
                const satelliteNames = updatedSatellites.map((sat) => sat.name).sort();
                if (satelliteNames.length > 0) {
                    const newSelectedSatellite = satelliteNames.includes(selectedSatellite)
                        ? selectedSatellite
                        : satelliteNames[0];
                    setSelectedSatellite(newSelectedSatellite);
                    const newEpochTLEDate = await window.electronAPI.getEpochTLEDate(
                        newSelectedSatellite,
                        selectedTLESource
                    );
                    if (!newEpochTLEDate.error) {
                        setEpochTLEDate(newEpochTLEDate);
                        await fetchSatellitePositionForObserver();
                        await fetchSatellitePassesForObserver();
                        setTleUpdateTrigger((prev) => prev + 1);
                    } else {
                        setNotification("Failed to fetch updated Epoch TLE date.");
                        setTimeout(() => setNotification(null), 3000);
                    }
                } else {
                    setNotification("No satellites found after update.");
                    setTimeout(() => setNotification(null), 3000);
                }
            } else {
                setNotification(result.error || "Failed to update TLE data.");
                setTimeout(() => setNotification(null), 3000);
            }
        } catch (error) {
            setNotification(error.message || "An error occurred while updating TLE.");
            setTimeout(() => setNotification(null), 3000);
        }
    };

    useEffect(() => {
        const initializeApp = async () => {
            console.log("=".repeat(80));
            console.log("🚀 [ORSYNC-STARTUP] Initializing OrSync Application");
            console.log(`   Version: OrSync v25.0.0`);
            console.log(`   Features: Azimuth Continuation ENABLED`);
            console.log(`   Startup Time: ${new Date().toISOString()}`);
            console.log("=".repeat(80));

            setIsLoading(true);
            await window.electronAPI.initializeTLESources();
            await fetchSerialPorts();
            await loadTLESources();
            await loadObservers();
            setIsLoading(false);

            console.log("✅ [ORSYNC-STARTUP] Application initialization complete");
            console.log("   Ready for satellite tracking operations");
            console.log("=".repeat(80));
        };
        initializeApp();
    }, []);

    // Event listener untuk aktivitas mouse
    useEffect(() => {
        const canvas = document.getElementById("globeCanvas");
        if (!canvas) {
            console.warn("Canvas with id 'globeCanvas' not found.");
            return;
        }

        const activityEvents = ["mousemove", "mousedown", "mouseup", "wheel", "click"];
        activityEvents.forEach((event) => {
            canvas.addEventListener(event, updateLastActivity);
        });

        return () => {
            activityEvents.forEach((event) => {
                canvas.removeEventListener(event, updateLastActivity);
            });
        };
    }, []);

    useEffect(() => {
        const inactivityThreshold = 60 * 1000; // 1 menit
        // Setelah lastActivity berubah, jadwalkan centerToObserver sekali setelah threshold
        const timeoutId = setTimeout(() => {
            centerToObserver();
        }, inactivityThreshold);

        // Saat lastActivity berubah (ada aktivitas baru), batalkan timeout sebelumnya
        return () => clearTimeout(timeoutId);
    }, [lastActivity]);

    useEffect(() => {
        if (!isLoading) {
            fetchSatellitePositionForObserver();
            fetchSatellitePassesForObserver();
            fetchSatelliteOrbitPositionsForObserver();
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
            console.log("─".repeat(80));
            console.log("🤖 [MODE-CHANGE] Switching to AUTOMATIC tracking");
            console.log(`   Satellite: ${selectedSatellite || "Not selected"}`);
            console.log(`   Observer: ${selectedObserver || "Not selected"}`);
            console.log("   Manual controls reset to 0°");
            setManualAzimuth(0);
            setManualElevation(0);
            setCommandSent("N/A");

            if (nextPass) {
                const now = new Date();
                const aosTime = new Date(nextPass.riseTime);
                const timeToAOS = aosTime - now;

                console.log(`⏳ Time to next AOS: ${timeToAOS / 60000} minutes`);

                if (timeToAOS <= 300000 && timeToAOS > 0) {
                    console.log("📡 Preparing antenna for next pass...");
                    const { riseAz, riseEl } = nextPass;

                    setPreparedPass(true);
                    setPreparedAzimuth(Math.round(riseAz));
                    setPreparedElevation(Math.round(riseEl));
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
                    // Reset azimuth tracking saat satelit out of range
                    const prevAz = lastSentAzimuthRef.current;
                    lastSentAzimuthRef.current = null;
                    if (prevAz !== null) {
                        console.log("🔄 [TRACKING-RESET] Satellite out of range");
                        console.log(`   Previous AZ tracking: ${prevAz}° → RESET`);
                    }
                }
            }

            if (satellitePositionRef.current) {
                const elevation = satellitePositionRef.current.elevation;
                setIsInRange(elevation > 0);
            }
            console.log("─".repeat(80));
        } else if (trackingMode === "manual") {
            console.log("─".repeat(80));
            console.log("🎮 [MODE-CHANGE] Switching to MANUAL control");
            console.log("   Auto tracking stopped");
            console.log("   User has full antenna control");
            setPreparedPass(false);
            setPreparedAzimuth("N/A");
            setPreparedElevation("N/A");
            setNextPass(null);
            // Reset azimuth tracking saat switch ke manual mode
            const prevAz = lastSentAzimuthRef.current;
            lastSentAzimuthRef.current = null;
            if (prevAz !== null) {
                console.log("🔄 [TRACKING-RESET] Switched to manual mode");
                console.log(`   Previous AZ tracking: ${prevAz}° → RESET`);
            }
        }
    }, [trackingMode]);

    useEffect(() => {
        if (!isInRange) {
            console.log("🚫 Satellite is out of range. Resetting tracking.");
            if (!nextPass) {
                setPreparedPass(false);
                setPreparedAzimuth(0);
                setPreparedElevation(0);
            }
        } else {
            console.log("✅ Satellite is in range.");
        }
    }, [isInRange, nextPass]);

    useEffect(() => {
        if (!isInRange || selectedSatellite || selectedObserver) {
            fetchSatellitePassesForObserver();
        }

        if (!isInRange && isConnected && trackingMode === "auto") {
            window.electronAPI
                .sendCommand("AZ0EL0")
                .then(() => {
                    console.log("🅿️ [PARKING] Antenna parked at AZ: 0 EL: 0");
                    // Reset azimuth tracking saat parking
                    const prevAz = lastSentAzimuthRef.current;
                    lastSentAzimuthRef.current = 0;
                    console.log(`   AZ tracking updated: ${prevAz}° → 0° (parked position)`);
                })
                .catch((error) => {
                    setErrorMessage(`⚠️ Error parking antenna: ${error.message}`);
                });
        }
    }, [selectedSatellite, selectedObserver, isInRange, trackingMode]);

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

            if (!nextPass || nextPass.riseTime !== closestPass.riseTime) {
                setPreparedPass(false);
            }
            setNextPass(closestPass);

            const aosTime = new Date(closestPass.riseTime);
            const losTime = new Date(closestPass.setTime);

            const aosDiff = aosTime - now;
            const losDiff = losTime - now;

            setTimeToAOS(aosDiff > 0 ? formatTimeDifference(aosDiff) : "Now");
            setTimeToLOS(losDiff > 0 ? formatTimeDifference(losDiff) : "Now");

            const isNowInRange = now >= aosTime && now <= losTime;
            setIsInRange(isNowInRange);

            if (
                isConnected &&
                trackingMode === "auto" &&
                aosDiff <= 300000 &&
                aosDiff > 0 &&
                !preparedPass
            ) {
                const { riseAz, riseEl } = closestPass;
                console.log(closestPass);

                // Hitung azimuth yang efisien untuk preparation
                const efficientPrepAz = calculateEfficientAzimuth(
                    Math.round(riseAz),
                    lastSentAzimuthRef.current
                );
                const command = `AZ${efficientPrepAz}EL${Math.round(riseEl)}`;

                window.electronAPI
                    .sendCommand(command)
                    .then(() => {
                        console.log("🎯 [PRE-POSITIONING] Antenna prepared for next pass");
                        console.log(`   Satellite: ${selectedSatellite}`);
                        console.log(
                            `   Raw AOS Position: AZ ${Math.round(riseAz)}° EL ${Math.round(
                                riseEl
                            )}°`
                        );
                        console.log(`   Command Sent: AZ${efficientPrepAz}EL${Math.round(riseEl)}`);
                        if (efficientPrepAz !== Math.round(riseAz)) {
                            console.log(
                                `   🔄 CONTINUATION APPLIED: ${Math.round(
                                    riseAz
                                )}° → ${efficientPrepAz}°`
                            );
                        }
                        console.log(`   Time to AOS: ${formatTimeDifference(aosDiff)}`);

                        setPreparedPass(true);
                        setPreparedAzimuth(efficientPrepAz);
                        setPreparedElevation(Math.round(riseEl));
                        lastSentAzimuthRef.current = efficientPrepAz;
                    })
                    .catch((error) => {
                        setErrorMessage(`⚠️ Error preparing antenna: ${error.message}`);
                    });
            }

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

    // useEffect untuk memantau posisi satelit dan memperbarui orbit path
    useEffect(() => {
        let isUpdatingTLE = false; // Prevent overlapping TLE updates
        let lastStatusLogTime = 0;

        const interval = setInterval(() => {
            const now = new Date();
            setCurrentTime(formatUTC(now));
            fetchSatellitePositionForObserver();

            // Log status summary every minute
            if (now.getTime() - lastStatusLogTime >= 60000) {
                const currentPos = satellitePositionRef.current;
                console.log("📊 [STATUS] OrSync tracking summary");
                console.log(`   Time: ${formatUTC(now)}`);
                console.log(`   Satellite: ${selectedSatellite || "None"}`);
                console.log(`   Observer: ${selectedObserver || "None"}`);
                console.log(`   Mode: ${trackingMode.toUpperCase()}`);
                console.log(`   Connection: ${isConnected ? "✅ Connected" : "❌ Disconnected"}`);
                if (currentPos) {
                    console.log(
                        `   Current Position: AZ ${Math.round(currentPos.azimuth)}° EL ${Math.round(
                            currentPos.elevation
                        )}°`
                    );
                    console.log(`   In Range: ${isInRange ? "✅ YES" : "❌ NO"}`);
                }
                console.log(
                    `   AZ Tracking: ${
                        lastSentAzimuthRef.current !== null
                            ? lastSentAzimuthRef.current + "°"
                            : "Not set"
                    }`
                );
                if (nextPass) {
                    console.log(`   Next Pass: ${timeToAOS} to AOS`);
                }
                lastStatusLogTime = now.getTime();
            }

            // Periksa apakah orbit path perlu diperbarui
            if (checkOrbitPathCompletion()) {
                console.log("Satellite has passed the last orbit point. Refreshing orbit path...");
                updateOrbitPath();
            }

            // Check for 00:00:00 UTC to update TLE
            const utcHours = now.getUTCHours();
            const utcMinutes = now.getUTCMinutes();
            const utcSeconds = now.getUTCSeconds();
            const isMidnightUTC = utcHours === 0 && utcMinutes === 0 && utcSeconds < 1; // 1-second tolerance
            const oneDayInMs = 24 * 60 * 60 * 1000;
            const lastUpdate = lastTLEUpdateRef.current ? new Date(lastTLEUpdateRef.current) : null;
            const isDayPassed = !lastUpdate || now - lastUpdate >= oneDayInMs;

            if (isMidnightUTC && isDayPassed && selectedTLESource && !isUpdatingTLE) {
                isUpdatingTLE = true;
                console.log("🕛 Auto-updating TLE at 00:00:00 UTC");
                handleUpdateTLE()
                    .then(() => {
                        lastTLEUpdateRef.current = now.toISOString();
                        setNotification("TLE auto-updated successfully!");
                        setTimeout(() => setNotification(null), 3000);
                    })
                    .catch((error) => {
                        console.error("Error during auto TLE update:", error);
                        setNotification(`Failed to auto-update TLE: ${error.message}`);
                        setTimeout(() => setNotification(null), 3000);
                    })
                    .finally(() => {
                        isUpdatingTLE = false;
                    });
            }

            if (isConnected) {
                if (trackingMode === "auto" && isInRange) {
                    sendCommandAuto();
                }
                window.electronAPI.sendCommand("C2").catch((error) => {
                    setErrorMessage(`⚠️ Error requesting actual data: ${error.message}`);
                });
            }
        }, 1000);

        const handleSerialData = (data) => {
            console.log("📡 [SERIAL-DATA] Received from antenna controller");
            console.log(`   Raw data: ${JSON.stringify(data)}`);
            if (data.azimuth !== undefined) {
                console.log(`   Current Azimuth: ${data.azimuth}°`);
                setCurrentAzimuth(data.azimuth);
            }
            if (data.elevation !== undefined) {
                console.log(`   Current Elevation: ${data.elevation}°`);
                setCurrentElevation(data.elevation);
            }
        };

        if (isConnected) {
            window.electronAPI.onSerialData(handleSerialData);
        }

        return () => {
            clearInterval(interval);
            if (isConnected) {
                window.electronAPI.removeSerialDataListener();
            }
        };
    }, [
        isConnected,
        selectedSatellite,
        selectedObserver,
        trackingMode,
        isInRange,
        orbitPositions,
        selectedTLESource,
    ]);

    const handleLicenseVerified = (licenseData, isLimited = false) => {
        console.log("📥 handleLicenseVerified called with:", { licenseData, isLimited });

        if (isLimited) {
            console.log("🔒 App running in limited mode");
            setLicenseInfo(null); // No license info = limited mode
        } else {
            console.log("✅ License verified, setting full mode with data:", licenseData);
            setLicenseInfo(licenseData); // Has license info = full mode
        }

        console.log("🔄 License state updated, licenseInfo:", isLimited ? null : licenseData);
    };

    return (
        <LicenseManager onLicenseVerified={handleLicenseVerified}>
            <div className="flex flex-col h-screen relative">
                <TopNavBar
                    currentTime={currentTime}
                    epochTLE={epochTLEDate}
                    timeToAOS={timeToAOS}
                    timeToLOS={timeToLOS}
                    selectedSatellite={selectedSatellite}
                    selectedObserver={selectedObserver}
                    trackingMode={trackingMode}
                    setTrackingMode={setTrackingMode}
                    activeTab={activeTab}
                    tleSources={tleSources}
                    selectedTLESource={selectedTLESource}
                    setSelectedTLESource={setSelectedTLESource}
                    satellites={satellites}
                    setSatellites={setSatellites}
                    setSelectedSatellite={setSelectedSatellite}
                    loadSatellitesFromSource={loadSatellitesFromSource}
                    fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                    fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                    setEpochTLEDate={setEpochTLEDate}
                    ports={ports}
                    setPorts={setPorts}
                    selectedPortRef={selectedPortRef}
                    isConnected={isConnected}
                    setIsConnected={setIsConnected}
                    isConnecting={isConnecting}
                    setIsConnecting={setIsConnecting}
                    setErrorMessage={setErrorMessage}
                    observers={observers}
                    setSelectedObserver={setSelectedObserver}
                    baudRate={baudRate}
                    licenseInfo={licenseInfo}
                />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 relative overflow-hidden">
                        <WorldWindSetup
                            ref={worldWindRef}
                            selectedSatellite={selectedSatellite}
                            selectedObserver={selectedObserver}
                            observers={observers}
                            satellitePosition={satellitePositionRef.current}
                            passes={passes}
                            orbitPositions={orbitPositions}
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
                            licenseInfo={licenseInfo}
                        />
                        {/* Tombol Center to Observer */}
                        <button
                            onClick={centerToObserver}
                            className="absolute bottom-4 left-4 bg-green-500 hover:bg-green-700 text-white text-xl font-bold py-1 px-2 rounded shadow-lg z-50"
                            title="Center to Observer"
                        >
                            𖦏
                        </button>

                        {/* Tombol Reset WorldWind */}
                        <button
                            onClick={resetWorldWind}
                            className="absolute bottom-4 left-16 bg-blue-500 hover:bg-blue-700 text-white text-xl font-bold py-1 px-2 rounded shadow-lg z-50"
                            title="Reset Map"
                        >
                            🔁
                        </button>

                        {/* Limited Mode Watermark */}
                        {!licenseInfo && (
                            <div className="absolute bottom-4 right-4 text-gray-400 text-xs opacity-60 pointer-events-auto bg-black bg-opacity-20 px-2 py-1 rounded backdrop-blur-sm shadow-lg">
                                <div className="text-center leading-tight">
                                    <div className="font-medium">Limited Mode</div>
                                    <div>Some features may be restricted</div>
                                    <div
                                        className="text-blue-300 hover:text-blue-200 cursor-pointer underline"
                                        onClick={() => {
                                            // Trigger tab switch to About
                                            const aboutTab = document.querySelector(
                                                'input[aria-label="About"]'
                                            );
                                            if (aboutTab) {
                                                aboutTab.click();
                                                // Also open the setup panel
                                                const configButton =
                                                    document.getElementById("config-toggle");
                                                if (
                                                    configButton &&
                                                    !configButton.textContent.includes("⬇️")
                                                ) {
                                                    configButton.click();
                                                }
                                            }
                                        }}
                                    >
                                        Go to Setup/About
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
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
                        setPorts={setPorts}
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
                        handleUpdateTLE={handleUpdateTLE}
                        setNotification={setNotification}
                        setEpochTLEDate={setEpochTLEDate}
                        fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                        fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                        setTleUpdateTrigger={setTleUpdateTrigger}
                        baudRate={baudRate} // Oper baudRate ke NavBar
                        setBaudRate={setBaudRate} // Oper setBaudRate ke NavBar
                        licenseInfo={licenseInfo} // Oper licenseInfo ke NavBar
                        resetAzimuthTracking={resetAzimuthTracking} // Oper resetAzimuthTracking ke NavBar
                    />
                </div>
            </div>
        </LicenseManager>
    );
}

export default App;
