import React, { useState } from "react";

const SatObsAntSideBar = ({
    ports,
    selectedPortRef,
    isConnected,
    setIsConnected,
    isConnecting,
    setIsConnecting,
    setErrorMessage,
    observers,
    selectedObserver,
    setSelectedObserver,
    tleSources,
    selectedTLESource,
    setSelectedTLESource,
    satellites,
    setSatellites,
    selectedSatellite,
    setSelectedSatellite,
    loadSatellitesFromSource,
    epochTLEDate,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    setEpochTLEDate,
}) => {
    const [isUpdating, setIsUpdating] = useState(false);
    const [errorMessage, setLocalErrorMessage] = useState("");

    // Fungsi untuk toggle koneksi serial port
    const toggleConnection = async () => {
        setErrorMessage("");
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
            setErrorMessage(`Serial port error: ${error.message}`);
            setIsConnected(false);
        }
        setIsConnecting(false);
    };

    const handlePortChange = (e) => {
        selectedPortRef.current = e.target.value;
    };

    // Fungsi untuk memperbarui TLE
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
                        console.log("Epoch TLE updated to:", newEpochTLEDate);

                        // Panggil fungsi kalkulasi untuk memperbarui data di App
                        await fetchSatellitePositionForObserver();
                        await fetchSatellitePassesForObserver();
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

    const closeErrorPopup = () => {
        setLocalErrorMessage("");
    };

    return (
        <div className="p-4 flex flex-col gap-4">
            {/* Popup Error */}
            {errorMessage && (
                <div className="fixed inset-0 flex items-center justify-center bg-opacity-50 z-50">
                    <div className="bg-white p-4 rounded shadow-lg max-w-sm w-full">
                        <h3 className="text-lg font-semibold text-red-600">Error</h3>
                        <p className="text-sm mt-2">{errorMessage}</p>
                        <button
                            className="btn btn-sm btn-primary mt-4 w-full"
                            onClick={closeErrorPopup}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Serial Port Dropdown dan Tombol Connect */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Serial Port</h4>
                <select
                    className="select select-bordered select-sm w-full mb-2"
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
                <button
                    className="btn bg-blue-500 btn-sm w-full text-white"
                    onClick={toggleConnection}
                    disabled={isConnecting}
                >
                    {isConnecting ? "Connecting..." : isConnected ? "Disconnect" : "Connect"}
                </button>
            </div>

            {/* Observer Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Observer</h4>
                <select
                    className="select select-bordered select-sm w-full"
                    value={selectedObserver}
                    onChange={(e) => setSelectedObserver(e.target.value)}
                >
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

            {/* Satellite Source Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Satellite Source</h4>
                <select
                    className="select select-bordered select-sm w-full"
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

            {/* Satellite Name Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Satellite Name</h4>
                <select
                    className="select select-bordered select-sm w-full"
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
                <div className="text-xs mt-1">
                    {epochTLEDate ? `TLE Epoch: ${epochTLEDate}` : "No TLE data loaded"}
                </div>
            </div>

            {/* Tombol Update TLE */}
            <button
                className="btn bg-blue-500 btn-sm w-full text-white"
                onClick={handleUpdateTLE}
                disabled={isUpdating}
            >
                {isUpdating ? "Updating..." : "Update TLE"}
            </button>
        </div>
    );
};

export default SatObsAntSideBar;
