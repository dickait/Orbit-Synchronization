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
    setSelectedSatellite,
    loadSatellitesFromSource,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    setEpochTLEDate,
}) => {
    const [isUpdating, setIsUpdating] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [warningVisible, setWarningVisible] = useState(true); // State untuk mengontrol visibilitas peringatan

    const getDayDifference = () => {
        if (!epochTLE || !currentTime) return 0;

        const epochDate = new Date(epochTLE);
        const currentDate = new Date(currentTime);

        const timeDifference = currentDate - epochDate;
        const dayDifference = timeDifference / (1000 * 60 * 60 * 24);

        return dayDifference;
    };

    const isTLEOutdated = () => {
        return getDayDifference() > 10;
    };

    const handleUpdateTLE = async () => {
        if (!selectedTLESource) {
            setErrorMessage("Please select a TLE source to update.");
            return;
        }

        const source = tleSources.find((s) => s.name === selectedTLESource);
        if (!source || !source.url) {
            setErrorMessage(`No valid URL found for source: ${selectedTLESource}`);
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

                        await fetchSatellitePositionForObserver();
                        await fetchSatellitePassesForObserver();

                        setWarningVisible(true); // Reset peringatan agar muncul lagi jika TLE tetap outdated
                    } else {
                        setErrorMessage("Failed to fetch updated Epoch TLE date.");
                    }
                } else {
                    setErrorMessage("No satellites found after update.");
                }
            } else {
                setErrorMessage(result.error || "Failed to update TLE data.");
            }
        } catch (error) {
            setErrorMessage(error.message || "An error occurred while updating TLE.");
        } finally {
            setIsUpdating(false);
        }
    };

    const closeErrorPopup = () => {
        setErrorMessage("");
    };

    const dismissWarning = () => {
        setWarningVisible(false); // Sembunyikan peringatan saat ini
    };

    useEffect(() => {
        // Reset peringatan ke visible setiap kali selectedSatellite berubah
        setWarningVisible(true);
    }, [selectedSatellite]);

    return (
        <div
            className={`fixed top-4 left-1/2 transform -translate-x-1/2 bg-white shadow-lg rounded-2xl px-8 py-4 z-40 flex flex-col gap-y-3 transition-all duration-300 ease-in-out ${
                activeTab ? "ml-[-160px]" : "ml-0"
            }`}
            style={{ isolation: "isolate" }}
        >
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

            {/* Baris 1 */}
            <div className="grid grid-cols-[200px_200px_260px] items-center">
                <span className="text-sm font-semibold text-gray-600">⏰ {currentTime}</span>
                <span className="text-sm font-semibold text-gray-600">
                    🛰 Sat: {selectedSatellite}
                </span>
                <div className="flex flex-col">
                    <span
                        className={`text-sm font-semibold ${
                            isTLEOutdated() ? "text-red-600" : "text-gray-600"
                        }`}
                    >
                        🔄 Epoch TLE: {epochTLE}
                    </span>
                    {isTLEOutdated() && selectedSatellite && warningVisible && (
                        <div className="mt-1 text-xs text-red-600 bg-red-100 p-1 rounded flex items-center justify-between">
                            <span>TLE is over 10 days old. Update recommended.</span>
                            <button
                                className="btn btn-xs btn-ghost text-red-600"
                                onClick={dismissWarning}
                            >
                                ✕
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Baris 2 */}
            <div className="grid grid-cols-[200px_200px_260px] items-center">
                {timeToAOS !== "Now" ? (
                    <span className="text-sm font-semibold text-gray-600">🕒 AOS: {timeToAOS}</span>
                ) : timeToLOS !== "Now" ? (
                    <span className="text-sm font-semibold text-gray-600">🕒 LOS: {timeToLOS}</span>
                ) : (
                    <span className="text-sm font-semibold text-gray-600">🕒 No Pass</span>
                )}

                <span className="text-sm font-semibold text-gray-600">
                    📡 Obs: {selectedObserver}
                </span>

                <div className="flex gap-x-2 justify-end">
                    <button
                        className="btn btn-xs bg-blue-500 text-white hover:bg-blue-700"
                        onClick={handleUpdateTLE}
                        disabled={isUpdating}
                    >
                        {isUpdating ? "Updating..." : "🔄 Update TLE"}
                    </button>
                    <select
                        className={`select select-xs ${
                            trackingMode === "auto"
                                ? "bg-green-500 border-green-700"
                                : "bg-red-500 border-red-700"
                        } text-white`}
                        value={trackingMode}
                        onChange={(e) => setTrackingMode(e.target.value)}
                    >
                        <option value="manual" className="bg-red-500">
                            Disable Tracking
                        </option>
                        <option value="auto" className="bg-green-500">
                            Auto Tracking
                        </option>
                    </select>
                </div>
            </div>
        </div>
    );
};

export default TopNavBar;
