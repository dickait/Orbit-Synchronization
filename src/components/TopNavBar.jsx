import React, { useState, useEffect } from "react";

const TopNavBar = ({
  currentTime,
  epochTLE,
  timeToAOS,
  timeToLOS,
  selectedSatellite,
  selectedObserver,
  trackingMode,
  setTrackingMode,
  activeTab,
  tleSources,
  selectedTLESource,
  setSelectedTLESource,
  satellites,
  setSatellites,
  setSelectedSatellite,
  loadSatellitesFromSource,
  fetchSatellitePositionForObserver,
  fetchSatellitePassesForObserver,
  setEpochTLEDate,
  ports,
  selectedPortRef,
  isConnected,
  setIsConnected,
  isConnecting,
  setIsConnecting,
  setErrorMessage,
  observers,
  setSelectedObserver,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [localErrorMessage, setLocalErrorMessage] = useState("");
  const [warningVisible, setWarningVisible] = useState(true);

  const getDayDifference = () => {
    if (!epochTLE) return 0;
    const epochDate = new Date(epochTLE);
    const currentDate = new Date();
    const timeDifference = currentDate - epochDate;
    const dayDifference = timeDifference / (1000 * 60 * 60 * 24);
    return dayDifference;
  };

  const isTLEOutdated = () => {
    return getDayDifference() > 10;
  };

  const handleUpdateTLE = async () => {
    if (!selectedTLESource) {
      setLocalErrorMessage("Please select a TLE source to update.");
      return;
    }
    const source = tleSources.find((s) => s.name === selectedTLESource);
    if (!source || !source.url) {
      setLocalErrorMessage(`No valid URL found for source: ${selectedTLESource}`);
      return;
    }
    setIsUpdating(true);
    try {
      const result = await window.electronAPI.saveTLESource(source.name, source.url);
      if (result.success) {
        console.log("TLE updated successfully for:", selectedTLESource);
        await loadSatellitesFromSource(selectedTLESource);
        setSelectedTLESource(selectedTLESource);
        const updatedSatellites = await window.electronAPI.readTLEFromSource(selectedTLESource);
        const satelliteNames = updatedSatellites.map((sat) => sat.name).sort();
        if (satelliteNames.length > 0) {
          const newSelectedSatellite = satelliteNames.includes(selectedSatellite) ? selectedSatellite : satelliteNames[0];
          setSelectedSatellite(newSelectedSatellite);
          const newEpochTLEDate = await window.electronAPI.getEpochTLEDate(newSelectedSatellite, selectedTLESource);
          if (!newEpochTLEDate.error) {
            setEpochTLEDate(newEpochTLEDate);
            console.log("Epoch TLE updated to:", newEpochTLEDate);
            await fetchSatellitePositionForObserver();
            await fetchSatellitePassesForObserver();
            setWarningVisible(true);
          } else {
            setLocalErrorMessage("Failed to fetch updated Epoch TLE date.");
          }
        } else {
          setLocalErrorMessage("No satellites found after update.");
        }
      } else {
        setLocalErrorMessage(result.error || "Failed to update TLE data.");
      }
    } catch (error) {
      setLocalErrorMessage(error.message || "An error occurred while updating TLE.");
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleConnection = async () => {
    setLocalErrorMessage("");
    setIsConnecting(true);
    try {
      if (isConnected) {
        await window.electronAPI.disconnectSerialPort();
        setIsConnected(false);
      } else {
        if (!selectedPortRef.current) throw new Error("No serial port selected!");
        await window.electronAPI.openSerialPort(selectedPortRef.current);
        setIsConnected(true);
      }
    } catch (error) {
      setLocalErrorMessage(`Serial port error: ${error.message}`);
      setIsConnected(false);
    }
    setIsConnecting(false);
  };

  const handlePortChange = (e) => {
    selectedPortRef.current = e.target.value;
  };

  const closeErrorPopup = () => {
    setLocalErrorMessage("");
  };

  const dismissWarning = () => {
    setWarningVisible(false);
  };

  useEffect(() => {
    setWarningVisible(true);
  }, [selectedSatellite]);

  return (
    <div className="navbar fixed top-0 w-full bg-base-200 shadow-md z-40 h-[67px]" style={{ isolation: "isolate" }}>
      <div className="w-full flex flex-col gap-y-1">
        {localErrorMessage && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
            <div className="bg-base-100 p-6 rounded-lg shadow-xl max-w-md w-full">
              <h3 className="text-lg font-semibold text-error">Error</h3>
              <p className="text-sm mt-2 text-base-content">{localErrorMessage}</p>
              <button className="btn btn-sm btn-primary mt-4 w-full" onClick={closeErrorPopup}>
                Close
              </button>
            </div>
          </div>
        )}

        {/* Baris 1 */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-sm">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-base-content">⏰</span>
            <span className="font-semibold text-base-content">{currentTime}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-base-content text-xs w-20 truncate">Port:</span>
              <select
                className="select select-bordered select-xs truncate"
                value={selectedPortRef.current || ""}
                onChange={handlePortChange}
                disabled={isConnected || isConnecting}
              >
                <option value="" disabled>
                  Select a port
                </option>
                {ports && ports.length > 0 ? (
                  ports.map((port) => (
                    <option key={port.path} value={port.path}>
                      {port.path} {port.manufacturer ? `- ${port.manufacturer}` : ""}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No ports available
                  </option>
                )}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-base-content text-xs w-20 truncate">Source TLE:</span>
              <select
                className="select select-bordered select-xs truncate"
                value={selectedTLESource}
                onChange={(e) => {
                  setSelectedTLESource(e.target.value);
                  loadSatellitesFromSource(e.target.value);
                }}
              >
                <option value="" disabled>
                  Select a TLE source
                </option>
                {tleSources && tleSources.length > 0 ? (
                  tleSources.map((source) => (
                    <option key={source.name} value={source.name}>
                      {source.name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No TLE sources available
                  </option>
                )}
              </select>
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className={`font-semibold text-xs ${isTLEOutdated() ? "text-error" : "text-base-content"}`}>🔄 TLE Epoch: {epochTLE}</span>
            </div>
            {isTLEOutdated() && selectedSatellite && warningVisible && (
              <div className="mt-0.5 text-[10px] text-error bg-error bg-opacity-10 p-0.5 rounded flex items-center justify-between">
                <span>TLE is over 10 days old. Update recommended.</span>
                <button className="btn btn-xs btn-ghost text-error" onClick={dismissWarning}>
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Baris 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center text-sm">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-base-content">🕒</span>
            <span className="font-semibold text-base-content">{timeToAOS !== "Now" ? `AOS: ${timeToAOS}` : timeToLOS !== "Now" ? `LOS: ${timeToLOS}` : "No Pass"}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-base-content text-xs w-20 truncate">Observer:</span>
              <select className="select select-bordered select-xs truncate" value={selectedObserver} onChange={(e) => setSelectedObserver(e.target.value)}>
                <option value="" disabled>
                  Select an observer
                </option>
                {observers && observers.length > 0 ? (
                  observers.map((observer) => (
                    <option key={observer.name} value={observer.name}>
                      {observer.name}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No observers available
                  </option>
                )}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-base-content text-xs w-20 truncate">Satellite:</span>
              <select className="select select-bordered select-xs truncate" value={selectedSatellite} onChange={(e) => setSelectedSatellite(e.target.value)}>
                <option value="" disabled>
                  Select a satellite
                </option>
                {satellites && satellites.length > 0 ? (
                  satellites.map((satellite) => (
                    <option key={satellite} value={satellite}>
                      {satellite}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No satellites available
                  </option>
                )}
              </select>
            </div>
          </div>
          <div className="flex gap-x-1 justify-end items-center">
            <button className="btn btn-xs btn-primary text-white" onClick={handleUpdateTLE} disabled={isUpdating}>
              {isUpdating ? "Updating..." : "🔄 Update TLE"}
            </button>
            <select
              className={`select select-xs text-white ${trackingMode === "auto" ? "bg-success border-success" : "bg-error border-error"}`}
              value={trackingMode}
              onChange={(e) => setTrackingMode(e.target.value)}
            >
              <option value="manual" className="bg-error text-white">
                Disable Tracking
              </option>
              <option value="auto" className="bg-success text-white">
                Auto Tracking
              </option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopNavBar;
