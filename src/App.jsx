import { useState, useEffect, useRef, useCallback } from "react";
import NavBar from "./components/NavBar";
import TabsSidebar from "./components/TabSideBar";
import TopNavBar from "./components/TopNavBar";
import WorldWindSetup from "./components/WorldWindSetup";

function App() {
  // State untuk UI
  const [currentTime, setCurrentTime] = useState(formatUTC(new Date()));
  const [selectedObserver, setSelectedObserver] = useState(null);
  const [ports, setPorts] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeTab, setActiveTab] = useState(null);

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
  const [isFetchingPasses, setIsFetchingPasses] = useState(false);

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

  // useRef untuk menyimpan data tanpa menyebabkan re-render
  const satellitePositionRef = useRef(null);
  const selectedPortRef = useRef("");
  const worldWindRef = useRef(null);
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Tambahkan state untuk toggle tab
  const [showTabs, setShowTabs] = useState(false);
  const [ttsStatus, setTtsStatus] = useState({
    prePass: false,
    inRange: false,
    oneMinBeforeLOS: false,
    los: false,
  });

  const handleToggleTabs = () => {
    setShowTabs((prev) => {
      console.log("showTabs akan menjadi:", !prev);
      return !prev;
    });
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

  // Format selisih waktu ke menit dan detik untuk TTS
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

  // Fungsi untuk memicu TTS menggunakan Web Speech API
  const triggerTTS = (message) => {
    if (!window.speechSynthesis) {
      console.warn("Web Speech API is not supported in this browser.");
      setNotification("TTS not supported in this browser.");
      setTimeout(() => setNotification(null), 3000);
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = "en-US";
      utterance.rate = 1.0;
      utterance.volume = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      console.log(`TTS triggered: ${message}`);
    } catch (error) {
      console.warn(`TTS error: ${error.message}`);
    }
  };

  // Fungsi untuk menyalakan alert TTS 3 kali berdasarkan jenis alert
  const triggerTTSAlert = async (alertType, aosDiff = 0) => {
    let message = "";
    switch (alertType) {
      case "prePass":
        message = `Pre-pass alert: Satellite ${selectedSatellite} will be in range in ${formatTimeForTTS(aosDiff)} for ${selectedObserver}.`;
        break;
      case "inRange":
        message = `Satellite ${selectedSatellite} is now in range for ${selectedObserver}.`;
        break;
      case "oneMinBeforeLOS":
        message = `Warning: Satellite ${selectedSatellite} will lose signal in 1 minute from ${selectedObserver}.`;
        break;
      case "los":
        message = `Satellite ${selectedSatellite} has lost signal from ${selectedObserver}.`;
        break;
      default:
        console.warn(`Unknown alert type: ${alertType}`);
        return;
    }

    // Putar TTS sebanyak 3 kali dengan jeda
    for (let i = 0; i < 3; i++) {
      triggerTTS(message);
      await new Promise((resolve) => setTimeout(resolve, 3000)); // Jeda 3 detik
    }
  };

  // Fungsi untuk mengatur ulang tampilan
  const resetView = () => {
    if (worldWindRef.current && worldWindRef.current.getWorldWindow) {
      const wwd = worldWindRef.current.getWorldWindow();
      if (wwd) {
        const selectedObserverData = observers.find((obs) => obs.name === selectedObserver);
        const longitude = selectedObserverData ? selectedObserverData.longitude : 118;
        wwd.navigator.range = 23700000;
        wwd.goTo(new WorldWind.Location(1, longitude));
        wwd.redraw();
        console.log(`View reset to range: 23700000, location: (1, ${longitude})`);
      } else {
        console.warn("WorldWind instance not available.");
      }
    } else {
      console.warn("WorldWind ref not available.");
    }
  };

  // Fungsi untuk memperbarui waktu aktivitas terakhir
  const updateLastActivity = () => {
    setLastActivity(Date.now());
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
      const result = await window.electronAPI.editTLESource(editTLESource.name, updatedTLESource.url);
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
    if (!observer.name || isNaN(observer.latitude) || isNaN(observer.longitude) || isNaN(observer.altitude)) {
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
    if (isNaN(updatedObserver.latitude) || isNaN(updatedObserver.longitude) || isNaN(updatedObserver.altitude)) {
      alert("Data must be valid!");
      return;
    }
    try {
      const result = await window.electronAPI.updateObserver(editObserver.name, updatedObserver);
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

  const fetchSatellitePositionForObserver = useCallback(async () => {
    if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
    try {
      const position = await window.electronAPI.getSatellitePositionForObserver(selectedSatellite, selectedObserver, selectedTLESource);
      if (position.error) {
        setErrorMessage(`Error fetching satellite position: ${position.error}`);
      } else {
        satellitePositionRef.current = position;
      }
    } catch (error) {
      setErrorMessage(`Error fetching satellite position: ${error.message}`);
    }
  }, [selectedTLESource, selectedSatellite, selectedObserver]);

  const fetchSatelliteOrbitPositionsForObserver = useCallback(async () => {
    if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
    try {
      const now = new Date();
      const positions = await window.electronAPI.getSatelliteOrbitPositionsForObserver(selectedSatellite, selectedObserver, selectedTLESource, now.toISOString());
      if (positions.error) {
        setErrorMessage(`Error fetching orbit positions: ${positions.error}`);
      } else {
        setOrbitPositions(positions);
        console.log("Updated orbit positions:", positions);
      }
    } catch (error) {
      setErrorMessage(`Error fetching orbit positions: ${error.message}`);
    }
  }, [selectedTLESource, selectedSatellite, selectedObserver]);

  const fetchSatellitePassesForObserver = useCallback(async () => {
    if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
    try {
      const now = new Date();
      const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const passes = await window.electronAPI.getSatellitePassesForObserver(selectedSatellite, selectedObserver, selectedTLESource, now.toISOString(), endTime.toISOString());
      if (passes.error) {
        setErrorMessage(`Error fetching satellite passes: ${passes.error}`);
      } else {
        setPasses(passes);
        console.log("Updated satellite passes:", passes);
      }
    } catch (error) {
      setErrorMessage(`Error fetching satellite passes: ${error.message}`);
    }
  }, [selectedTLESource, selectedSatellite, selectedObserver]);

  const fetchEpochTLEDate = useCallback(async () => {
    if (!selectedTLESource || !selectedSatellite) return;
    try {
      const epochTLEDate = await window.electronAPI.getEpochTLEDate(selectedSatellite, selectedTLESource);
      if (epochTLEDate.error) {
        setErrorMessage(`Error fetching epoch TLE date: ${epochTLEDate.error}`);
      } else {
        setEpochTLEDate(epochTLEDate);
      }
    } catch (error) {
      setErrorMessage(`Error fetching epoch TLE date: ${error.message}`);
    }
  }, [selectedTLESource, selectedSatellite]);

  // Fungsi untuk memeriksa apakah satelit telah melewati titik terakhir orbit path
  const checkOrbitPathCompletion = () => {
    if (!orbitPositions.length || !satellitePositionRef.current) return false;

    const lastOrbitPoint = orbitPositions[orbitPositions.length - 1];
    const lastOrbitTime = new Date(lastOrbitPoint.time);
    const now = new Date();
    return now >= lastOrbitTime;
  };

  // Fungsi untuk memperbarui orbit path
  const updateOrbitPath = async () => {
    if (!selectedTLESource || !selectedSatellite || !selectedObserver) return;
    try {
      const now = new Date();
      const positions = await window.electronAPI.getSatelliteOrbitPositionsForObserver(selectedSatellite, selectedObserver, selectedTLESource, now.toISOString());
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

  const sendCommandAuto = async () => {
    if (!isConnected || trackingMode !== "auto") return;
    // console.log("📡 [AUTO] Checking isInRange:", isInRange);
    if (!isInRange) {
      // console.log("🚫 [AUTO] Command not sent: Out of range");
      return;
    }
    if (!satellitePositionRef.current) return;

    const azimuth = Math.round(satellitePositionRef.current.azimuth);
    const elevation = Math.round(satellitePositionRef.current.elevation);

    if (elevation < 0 || elevation > 90) return;

    const command = `AZ${azimuth}EL${elevation}`;
    try {
      // console.log("🚀 [AUTO] Sending Command:", command);
      await window.electronAPI.sendCommand(command);
    } catch (error) {
      setErrorMessage(`Error sending auto command: ${error.message}`);
    }
  };

  const sendCommandManual = async () => {
    if (!isConnected || trackingMode !== "manual") return;
    console.log("📡 [MANUAL] Sending manual command...");
    const azimuth = Math.round(manualAzimuth);
    const elevation = Math.round(manualElevation);

    if (elevation < 0 || elevation > 90) return;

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

  useEffect(() => {
    const initializeApp = async () => {
      setIsLoading(true);
      await window.electronAPI.initializeTLESources();
      await fetchSerialPorts();
      await loadTLESources();
      await loadObservers();
      setIsLoading(false);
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

  // Logika inaktivitas
  useEffect(() => {
    const interval = setInterval(() => {
      const currentTimeDate = new Date(currentTime);
      const currentTimestamp = currentTimeDate.getTime();
      const timeSinceLastActivity = currentTimestamp - lastActivity;
      const inactivityThreshold = 60 * 1000;

      if (timeSinceLastActivity >= inactivityThreshold) {
        resetView();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentTime, lastActivity]);

  useEffect(() => {
    if (!isLoading) {
      setIsFetchingPasses(true);
      fetchSatellitePositionForObserver();
      fetchSatellitePassesForObserver().finally(() => setIsFetchingPasses(false));
      fetchSatelliteOrbitPositionsForObserver();
      fetchEpochTLEDate();
    }
  }, [
    selectedSatellite,
    selectedObserver,
    selectedTLESource,
    isLoading,
    tleUpdateTrigger,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    fetchSatelliteOrbitPositionsForObserver,
    fetchEpochTLEDate,
  ]);

  useEffect(() => {
    if (!isConnected) {
      setCurrentAzimuth("N/A");
      setCurrentElevation("N/A");
    }
  }, [isConnected]);

  // Reset state terkait saat selectedObserver atau selectedSatellite berubah
  useEffect(() => {
    window.speechSynthesis.cancel(); // Batalkan semua TTS yang sedang berjalan
    setTtsStatus({
      prePass: false,
      inRange: false,
      oneMinBeforeLOS: false,
      los: false,
    });
    setIsInRange(false);
    setPasses([]);
    setNextPass(null);
    setTimeToAOS("N/A");
    setTimeToLOS("N/A");
    setPreparedPass(false);
    setPreparedAzimuth("N/A");
    setPreparedElevation("N/A");
    console.log("📡 Reset ttsStatus, isInRange, passes, nextPass, timeToAOS, timeToLOS, and preparedPass due to change in selectedSatellite or selectedObserver");
  }, [selectedSatellite, selectedObserver]);

  useEffect(() => {
    if (trackingMode === "auto") {
      // console.log("🔄 Switching from MANUAL to AUTO: Resetting manual azimuth and elevation to 0.");
      setManualAzimuth(0);
      setManualElevation(0);
      setCommandSent("N/A");

      if (nextPass) {
        const now = new Date();
        const aosTime = new Date(nextPass.riseTime);
        const timeToAOS = aosTime - now;

        // console.log(`⏳ Time to next AOS: ${timeToAOS / 60000} minutes`);

        if (timeToAOS <= 300000 && timeToAOS > 0) {
          console.log("📡 Preparing antenna for next pass...");
          const { riseAz, riseEl } = nextPass;

          setPreparedPass(true);
          setPreparedAzimuth(Math.round(riseAz));
          setPreparedElevation(Math.round(riseEl));
          sendCommandAuto();
        } else {
          // if (isInRange) {
          //   console.log("Satellite is in range, but next pass is still too far, waiting...");
          // } else {
          //   console.log("🛑 Satellite is out of range, waiting...");
          // }
          setPreparedPass(false);
          setPreparedAzimuth("N/A");
          setPreparedElevation("N/A");
        }
      }

      if (satellitePositionRef.current) {
        const elevation = satellitePositionRef.current.elevation;
        setIsInRange(elevation > 0);
      }
    } else if (trackingMode === "manual") {
      console.log("🛑 Switching to MANUAL mode: Stopping auto tracking.");
      setPreparedPass(false);
      setPreparedAzimuth("N/A");
      setPreparedElevation("N/A");
      setNextPass(null);
    }
  }, [trackingMode, nextPass, isInRange, sendCommandAuto]);

  useEffect(() => {
    if (!isInRange) {
      // console.log("🚫 Satellite is out of range. Resetting tracking.");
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
  }, [isInRange, isConnected, trackingMode]);

  useEffect(() => {
    if (isFetchingPasses) {
      console.log("⏳ Waiting for passes to be fetched...");
      return;
    }

    if (!passes || passes.length === 0) {
      setNextPass(null);
      setTimeToAOS("N/A");
      setTimeToLOS("N/A");
      setIsInRange(false);
      setTtsStatus({ prePass: false, inRange: false, oneMinBeforeLOS: false, los: false });
      console.log("📡 No passes available, resetting all TTS-related states");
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

      // Stabilisasi isInRange dengan toleransi
      if (isNowInRange !== isInRange) {
        console.log(`📡 isInRange changed: ${isInRange} -> ${isNowInRange}`);
        setIsInRange(isNowInRange);
      }

      // Logika untuk alert TTS
      if (selectedSatellite && selectedObserver) {
        // In-range: Saat satelit dalam jangkauan
        if (isNowInRange && !ttsStatus.inRange) {
          triggerTTSAlert("inRange");
          setTtsStatus((prev) => ({ ...prev, inRange: true, prePass: false }));
          console.log("📡 inRange alert triggered:", ttsStatus);
        }

        // Pre-pass: 5 menit sebelum AOS, hanya jika tidak dalam jangkauan
        if (aosDiff <= 300000 && aosDiff > 5000 && !ttsStatus.prePass && !isNowInRange) {
          console.log("📡 Pre-pass alert triggered:", aosDiff, ttsStatus.prePass);
          triggerTTSAlert("prePass", aosDiff);
          setTtsStatus((prev) => ({ ...prev, prePass: true }));
        }

        // 1 menit sebelum LOS
        if (losDiff <= 60000 && losDiff > 0 && isNowInRange && !ttsStatus.oneMinBeforeLOS) {
          triggerTTSAlert("oneMinBeforeLOS");
          setTtsStatus((prev) => ({ ...prev, oneMinBeforeLOS: true }));
          console.log("📡 oneMinBeforeLOS alert triggered:", ttsStatus);
        }

        // LOS: Saat satelit kehilangan sinyal
        if (!isNowInRange && ttsStatus.inRange && !ttsStatus.los) {
          triggerTTSAlert("los");
          setTtsStatus((prev) => ({ ...prev, los: true, inRange: false }));
          console.log("📡 los alert triggered:", ttsStatus);
        }

        // Reset status TTS setelah LOS untuk pass berikutnya
        if (!isNowInRange && ttsStatus.los) {
          setTtsStatus({
            prePass: false,
            inRange: false,
            oneMinBeforeLOS: false,
            los: false,
          });
          console.log("📡 ttsStatus reset after LOS:", ttsStatus);
        }
      }

      if (isConnected && trackingMode === "auto" && aosDiff <= 300000 && aosDiff > 0 && !preparedPass) {
        const { riseAz, riseEl } = closestPass;
        console.log("📡 Preparing antenna for next pass:", closestPass);
        const command = `AZ${Math.round(riseAz)}EL${Math.round(riseEl)}`;

        window.electronAPI
          .sendCommand(command)
          .then(() => {
            console.log("📡 Antenna prepared for next pass at AZ:", riseAz, " EL:", riseEl);
            setPreparedPass(true);
            setPreparedAzimuth(Math.round(riseAz));
            setPreparedElevation(Math.round(riseEl));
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
      setTtsStatus({ prePass: false, inRange: false, oneMinBeforeLOS: false, los: false });
      console.log("📡 No future passes, resetting all TTS-related states");
    }
  }, [passes, currentTime, isConnected, nextPass, preparedPass, trackingMode, selectedSatellite, selectedObserver, ttsStatus, isFetchingPasses]);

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
    const interval = setInterval(() => {
      setCurrentTime(formatUTC(new Date()));
      fetchSatellitePositionForObserver();

      // Periksa apakah orbit path perlu diperbarui
      if (checkOrbitPathCompletion()) {
        console.log("Satellite has passed the last orbit point. Refreshing orbit path...");
        updateOrbitPath();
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
      clearInterval(interval);
      if (isConnected) {
        window.electronAPI.removeSerialDataListener();
      }
    };
  }, [isConnected, selectedSatellite, selectedObserver, trackingMode, isInRange, orbitPositions, fetchSatellitePositionForObserver]);

  return (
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
          />
          <button
            onClick={resetView}
            className="absolute bottom-4 left-4 bg-blue-500 hover:bg-blue-700 text-white text-xl font-bold py-1 px-2 rounded shadow-lg z-50"
            title="Center to Observer"
          >
            𖦏
          </button>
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
          handleUpdateTLE={async () => {
            setTleUpdateTrigger((prev) => prev + 1);
          }}
          setNotification={setNotification}
          setEpochTLEDate={setEpochTLEDate}
          fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
          fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
          setTleUpdateTrigger={setTleUpdateTrigger}
        />
      </div>
    </div>
  );
}

export default App;
