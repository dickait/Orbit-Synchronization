import React, { useState, useEffect, useMemo } from "react";
import LicenseRestrictedPopup from "./LicenseRestrictedPopup";

const TopNavBar = ({
    currentTime,
    epochTLE,
    timeToAOS,
    timeToLOS,
    selectedSatellite,
    selectedObserver,
    trackingMode,
    setTrackingMode,
    tleSources,
    selectedTLESource,
    setSelectedTLESource,
    satellites,
    setSelectedSatellite,
    loadSatellitesFromSource,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    setEpochTLEDate,
    ports,
    setPorts,
    selectedPortRef,
    isConnected,
    setIsConnected,
    isConnecting,
    setIsConnecting,
    observers,
    setSelectedObserver,
    baudRate, // Tambahkan prop baudRate
    licenseInfo, // Tambahkan prop licenseInfo
}) => {
    const [isUpdating, setIsUpdating] = useState(false);
    const [localErrorMessage, setLocalErrorMessage] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [notification, setNotification] = useState(null);
    const [isTLEOutdated, setIsTLEOutdated] = useState(false);
    const [showLicensePopup, setShowLicensePopup] = useState(false);

    const getDayDifference = () => {
        if (!epochTLE) return 0;
        const epochDate = new Date(epochTLE);
        const currentDate = new Date();
        const timeDifference = currentDate - epochDate;
        const dayDifference = timeDifference / (1000 * 60 * 60 * 24);
        console.log(`Day difference: ${dayDifference}`);
        return dayDifference;
    };

    useEffect(() => {
        const checkTLEOutdated = () => {
            setIsTLEOutdated(getDayDifference() > 3);
        };

        checkTLEOutdated();
    }, [currentTime, epochTLE]);

    const handleUpdateTLE = async () => {
        // Check license first
        if (!licenseInfo) {
            setShowLicensePopup(true);
            return;
        }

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
                        setNotification("TLE updated successfully!");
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
            setTimeout(() => setNotification(null), 3000);
        }
    };

    const toggleConnection = async () => {
        if (isConnecting || isRefreshing) return;
        setNotification(null);
        setIsConnecting(true);
        try {
            if (isConnected) {
                await window.electronAPI.disconnectSerialPort();
                setIsConnected(false);
                setNotification("Disconnected successfully!");
            } else {
                if (!selectedPortRef.current) throw new Error("No serial port selected!");
                if (!baudRate || isNaN(baudRate) || baudRate <= 0)
                    throw new Error("Invalid baud rate!"); // Validasi baud rate
                await window.electronAPI.openSerialPort(selectedPortRef.current, baudRate); // Oper baudRate
                setIsConnected(true);
                setNotification("Connected successfully!");
            }
            setTimeout(() => setNotification(null), 3000);
        } catch (error) {
            setNotification(`Serial port error: ${error.message}`);
            setIsConnected(false);
            setTimeout(() => setNotification(null), 3000);
        } finally {
            setIsConnecting(false);
        }
    };

    const handleRefreshPorts = async () => {
        if (isConnecting || isRefreshing) return;
        setIsRefreshing(true);
        setNotification(null);

        if (!window.electronAPI || typeof window.electronAPI.getSerialPorts !== "function") {
            setNotification("Error: Serial port API not available");
            setIsRefreshing(false);
            setTimeout(() => setNotification(null), 3000);
            return;
        }

        if (typeof setPorts !== "function") {
            setNotification("Error: Invalid setPorts function");
            setIsRefreshing(false);
            setTimeout(() => setNotification(null), 3000);
            return;
        }

        try {
            const response = await window.electronAPI.getSerialPorts();
            const availablePorts = response.data || response;
            setPorts(availablePorts);
            if (!selectedPortRef.current && availablePorts.length > 0) {
                selectedPortRef.current = availablePorts[0].path;
            }
            setNotification("Serial ports refreshed successfully!");
            setTimeout(() => setNotification(null), 3000);
        } catch (error) {
            setNotification(`Error refreshing serial ports: ${error.message}`);
            setTimeout(() => setNotification(null), 3000);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handlePortChange = (e) => {
        selectedPortRef.current = e.target.value;
    };

    const closeErrorPopup = () => {
        setLocalErrorMessage("");
    };

    const closeLicensePopup = () => {
        setShowLicensePopup(false);
    };

    return (
        <div
            className="navbar fixed top-0 w-full bg-base-200 shadow-md z-40 h-[67px]"
            style={{ isolation: "isolate" }}
        >
            <div className="w-full flex flex-col gap-y-1">
                {/* Notification Popup */}
                {notification && (
                    <div
                        className={`fixed top-4 right-4 px-4 py-2 rounded shadow-lg animate-fade-in-out z-50 ${
                            notification.includes("successfully") ? "bg-green-500" : "bg-red-500"
                        } text-white`}
                    >
                        {notification}
                    </div>
                )}

                {/* Error Popup */}
                {localErrorMessage && (
                    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                        <div className="bg-base-100 p-6 rounded-lg shadow-xl max-w-md w-full">
                            <h3 className="text-lg font-semibold text-error">Error</h3>
                            <p className="text-sm mt-2 text-base-content">{localErrorMessage}</p>
                            <button
                                className="btn btn-sm btn-primary mt-4 w-full"
                                onClick={closeErrorPopup}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}

                {/* License Restriction Popup */}
                <LicenseRestrictedPopup
                    isVisible={showLicensePopup}
                    onClose={closeLicensePopup}
                    featureName="TLE Update feature"
                    description="is only available in the licensed version."
                />

                {/* Baris 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-[0.7fr_1.1fr_1fr_1.5fr] gap-2 items-center text-sm">
                    <div className="flex items-center gap-1">
                        <span className="font-semibold text-base-content">⏰</span>
                        <span className="font-semibold text-base-content">{currentTime}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                            <span className="font-semibold text-base-content text-xs w-45 truncate">
                                🔌 Port:
                            </span>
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
                                            {port.path}{" "}
                                            {port.manufacturer ? `- ${port.manufacturer}` : ""}
                                        </option>
                                    ))
                                ) : (
                                    <option value="" disabled>
                                        No ports available
                                    </option>
                                )}
                            </select>
                            <button
                                className="btn btn-xs bg-gray-500 text-white"
                                onClick={handleRefreshPorts}
                                disabled={isRefreshing || isConnecting}
                                title="Refresh Ports"
                            >
                                ⟳
                            </button>
                            <button
                                className={`btn btn-xs text-white ${
                                    isConnected
                                        ? "bg-green-500 hover:bg-red-500"
                                        : "bg-blue-500 hover:bg-green-500"
                                }`}
                                onClick={toggleConnection}
                                disabled={isConnecting || isRefreshing}
                                title={isConnected ? "Disconnect" : "Connect"}
                            >
                                {isConnecting ? "⏳" : isConnected ? "🔌" : "🔗"}
                            </button>
                        </div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                            <span className="font-semibold text-base-content text-xs w-30 truncate">
                                🌐 TLE Source:
                            </span>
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
                            <span
                                className={`font-semibold text-xs ${
                                    isTLEOutdated ? "text-error" : "text-base-content"
                                }`}
                            >
                                ☰ TLE Epoch: {epochTLE}
                                {isTLEOutdated && selectedSatellite && (
                                    <span className="text-error">{" (TLE is old > 3 days)"}</span>
                                )}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Baris 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-[0.7fr_1.1fr_1fr_1.5fr] gap-2 items-center text-sm">
                    <div className="flex items-center gap-1">
                        <span className="font-semibold text-base-content">🕒</span>
                        <span className="font-semibold text-base-content">
                            {timeToAOS !== "Now"
                                ? `AOS: ${timeToAOS}`
                                : timeToLOS !== "Now"
                                ? `LOS: ${timeToLOS}`
                                : "No Pass"}
                        </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1">
                            <span className="font-semibold text-base-content text-xs w-30 truncate">
                                📡 Observer:
                            </span>
                            <select
                                className="select select-bordered select-xs truncate"
                                value={selectedObserver}
                                onChange={(e) => setSelectedObserver(e.target.value)}
                            >
                                <option value="" disabled>
                                    Select an observer
                                </option>
                                {observers && observers.length > 0 ? (
                                    observers.map((observer) => (
                                        <option key={observer.name} value={observer.name}>
                                            {observer.name} ({observer.latitude},{" "}
                                            {observer.longitude}, {observer.altitude} m)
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
                            <span className="font-semibold text-base-content text-xs w-30 truncate">
                                🛰️ Satellite:
                            </span>
                            <select
                                className="select select-bordered select-xs truncate"
                                value={selectedSatellite}
                                onChange={(e) => setSelectedSatellite(e.target.value)}
                            >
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
                    <div className="flex gap-x-1 justify-start items-center">
                        <button
                            className={`btn btn-xs text-white ${
                                !licenseInfo
                                    ? "bg-gray-400 hover:bg-gray-500"
                                    : "bg-blue-500 hover:bg-blue-600"
                            }`}
                            onClick={handleUpdateTLE}
                            disabled={isUpdating}
                            title={
                                !licenseInfo
                                    ? "Update TLE - License Required (Click for details)"
                                    : "Update TLE"
                            }
                        >
                            {!licenseInfo
                                ? "🔒 Update TLE"
                                : isUpdating
                                ? "Updating..."
                                : "🔄 Update TLE"}
                        </button>
                        <select
                            className={`select select-xs text-white w-50 ${
                                trackingMode === "auto"
                                    ? "bg-green-500 border-success"
                                    : "bg-error border-error"
                            }`}
                            value={trackingMode}
                            onChange={(e) => setTrackingMode(e.target.value)}
                        >
                            <option value="manual" className="bg-error text-white">
                                Disable Tracking
                            </option>
                            <option value="auto" className="bg-green-500 text-white">
                                Enable Tracking
                            </option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TopNavBar;
