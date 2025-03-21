import React, { useState, useEffect } from "react";
import AntennaPositionNavbar from "./AntennaPositionNavbar";
import SatelliteInfoNavbar from "./SatelliteInfoNavbar";
import SatelliteNextPassesNavbar from "./SatelliteNextPassesNavbar";
import ObserverManager from "./ObserverManager";
import SatelliteManager from "./SatelliteManager";
import AntennaManager from "./AntennaManager";

const NavBar = ({
  currentAzimuth,
  currentElevation,
  trackingMode,
  satellitePositionRef,
  manualAzimuth,
  manualElevation,
  isConnected,
  preparedPass,
  preparedAzimuth,
  preparedElevation,
  isInRange,
  commandSent,
  satellitePosition,
  nextPass,
  timeToAOS,
  timeToLOS,
  selectedObserver,
  setSelectedObserver,
}) => {
  const [showTabs, setShowTabs] = useState(false);
  const [observers, setObservers] = useState([]);
  const [newObserver, setNewObserver] = useState({ name: "", latitude: "", longitude: "", altitude: "" });
  const [editObserver, setEditObserver] = useState(null);
  const [notification, setNotification] = useState(null);
  const [sourceTLEType, setSourceTLEType] = useState("link");
  const [tleSources, setTLESources] = useState([]);
  const [newTLESource, setNewTLESource] = useState({ name: "", link: "" });
  const [selectedTLESource, setSelectedTLESource] = useState("");
  const [satellites, setSatellites] = useState([]);
  const [selectedSatellite, setSelectedSatellite] = useState("");

  useEffect(() => {
    if (showTabs) {
      loadObservers();
      loadTLESources();
    }
  }, [showTabs]);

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

  const loadTLESources = async () => {
    try {
      const sourceList = await window.electronAPI.getTLESources();
      setTLESources(sourceList || []);
      if (sourceList?.length > 0 && !selectedTLESource) {
        setSelectedTLESource(sourceList[0].name);
      }
    } catch (err) {
      console.error("Error loading TLE sources:", err);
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

  const handleSaveTLESource = async () => {
    if (!newTLESource.name || !newTLESource.link) {
      alert("Source Name and Link must be filled!");
      return;
    }
    try {
      const result = await window.electronAPI.addTLESource(newTLESource);
      if (result.error) {
        alert(result.error);
        return;
      }
      const tleData = await window.electronAPI.fetchAndSaveTLE(newTLESource.link);
      if (tleData.error) {
        alert(tleData.error);
        return;
      }
      setNewTLESource({ name: "", link: "" });
      loadTLESources();
      setNotification("TLE Source has been saved and TLE.txt updated");
      setTimeout(() => setNotification(null), 3000);
      const satelliteList = await window.electronAPI.parseTLE(tleData.content);
      setSatellites(satelliteList.map((sat) => sat.name));
    } catch (err) {
      console.error("Error saving TLE source:", err);
      alert("Failed to save TLE source. Please try again.");
    }
  };

  const loadSatellitesFromSource = async (sourceName) => {
    try {
      const source = tleSources.find((s) => s.name === sourceName);
      if (!source) {
        alert("Selected source not found!");
        return;
      }
      const tleData = await window.electronAPI.fetchAndSaveTLE(source.link);
      if (tleData.error) {
        alert(tleData.error);
        return;
      }
      const satelliteList = await window.electronAPI.parseTLE(tleData.content);
      if (!satelliteList || satelliteList.length === 0) {
        alert("No valid satellites found in the TLE data!");
        return;
      }
      setSatellites(satelliteList.map((sat) => sat.name));
      if (satelliteList.length > 0 && !selectedSatellite) {
        setSelectedSatellite(satelliteList[0].name);
      }
      setNotification(`TLE updated successfully from ${sourceName}`);
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      console.error("Error updating TLE:", err);
      alert("Failed to update TLE. Please check the source URL and try again.");
    }
  };

  useEffect(() => {
    if (selectedTLESource && sourceTLEType === "link") {
      loadSatellitesFromSource(selectedTLESource);
    }
  }, [selectedTLESource, sourceTLEType]);

  return (
    <div className="fixed bottom-0 left-0 w-full flex flex-col z-50">
      <nav className="navbar bg-base-200 shadow-lg border-t border-gray-300 p-2">
        <div className="flex flex-row items-center justify-between w-full">
          <div className="flex justify-center w-4/12">
            <AntennaPositionNavbar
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
            />
          </div>
          <div className="flex justify-center w-4/12">
            <SatelliteInfoNavbar satellitePosition={satellitePosition} />
          </div>
          <div className="flex justify-center w-4/12">
            <SatelliteNextPassesNavbar nextPass={nextPass} timeToAOS={timeToAOS} timeToLOS={timeToLOS} isInRange={isInRange} />
          </div>
          <div className="flex justify-center w-1/12 relative z-50">
            <button
              className={`btn text-white py-2 px-4 rounded transition-all duration-300 ${showTabs ? "bg-blue-600" : "bg-[#1A77F2]"} hover:bg-[#1565C0]`}
              onClick={() => setShowTabs((prev) => !prev)}
              id="config-toggle"
            >
              Config {showTabs ? "⬇️" : "⬆️"}
            </button>
          </div>
        </div>
      </nav>

      <div
        className={`config-panel bg-base-100 shadow-lg border-t border-gray-300 transition-all duration-400 ease-in-out overflow-hidden z-40 ${
          showTabs ? "h-[calc(33vh-4rem)] opacity-100" : "h-0 opacity-0"
        }`}
      >
        <div className="tabs tabs-border">
          <input type="radio" name="config_tabs" className="tab" aria-label="Antenna" defaultChecked />
          <div className="tab-content bg-base-100 p-4 rounded-lg">
            <AntennaManager />
          </div>

          <input type="radio" name="config_tabs" className="tab" aria-label="Observer" />
          <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
            <ObserverManager
              observers={observers}
              selectedObserver={selectedObserver}
              setSelectedObserver={setSelectedObserver}
              newObserver={newObserver}
              setNewObserver={setNewObserver}
              editObserver={editObserver}
              setEditObserver={setEditObserver}
              handleAddObserver={handleAddObserver}
              handleUpdateObserver={handleUpdateObserver}
              handleEditObserver={handleEditObserver}
              handleDeleteObserver={handleDeleteObserver}
            />
          </div>

          <input type="radio" name="config_tabs" className="tab" aria-label="Satellite" />
          <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
            <SatelliteManager
              sourceTLEType={sourceTLEType}
              setSourceTLEType={setSourceTLEType}
              newTLESource={newTLESource}
              setNewTLESource={setNewTLESource}
              tleSources={tleSources}
              selectedTLESource={selectedTLESource}
              setSelectedTLESource={setSelectedTLESource}
              satellites={satellites}
              selectedSatellite={selectedSatellite}
              setSelectedSatellite={setSelectedSatellite}
              handleSaveTLESource={handleSaveTLESource}
              loadSatellitesFromSource={loadSatellitesFromSource}
            />
          </div>

          <input type="radio" name="config_tabs" className="tab" aria-label="Settings" />
          <div className="tab-content bg-base-100 p-4 rounded-lg">
            <h3 className="text-lg font-bold">Settings</h3>
            <p>Settings content goes here.</p>
          </div>
        </div>
      </div>

      {notification && <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded shadow-lg animate-fade-in-out">{notification}</div>}
    </div>
  );
};

export default NavBar;