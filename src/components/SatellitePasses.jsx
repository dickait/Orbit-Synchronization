import React, { useState, useEffect } from "react";

const SatellitePasses = ({
    passes,
    selectedSatellite,
    selectedObserver,
    observers,
    tleSources,
    satellites,
    loadSatellitesFromSource,
    epochTLEDate,
}) => {
    const [searchMode, setSearchMode] = useState("current");
    const [manualObserver, setManualObserver] = useState("");
    const [manualTLESource, setManualTLESource] = useState("");
    const [manualSatellite, setManualSatellite] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [manualPasses, setManualPasses] = useState([]);
    const [isUpdating, setIsUpdating] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [newEpochTLEDate, setNewEpochTLEDate] = useState("");
    const [warningVisible, setWarningVisible] = useState(true); // State untuk mengontrol visibilitas peringatan

    // Fungsi untuk mengambil epoch TLE berdasarkan satelit dan sumber
    const fetchEpochForManualSatellite = async (satellite, source) => {
        if (!satellite || !source) return;
        try {
            const newEpoch = await window.electronAPI.getEpochTLEDate(satellite, source);
            if (newEpoch.error) {
                setErrorMessage(`Error fetching TLE epoch: ${newEpoch.error}`);
            } else {
                setNewEpochTLEDate(newEpoch);
                console.log("New TLE epoch for manual satellite:", newEpoch);
            }
        } catch (error) {
            setErrorMessage(`Error fetching TLE epoch: ${error.message}`);
        }
    };

    // Hitung selisih hari untuk epoch TLE
    const getDayDifference = (tleDate) => {
        if (!tleDate) return 0;

        const epochDate = new Date(tleDate);
        const currentDate = new Date();
        const timeDifference = currentDate - epochDate;
        const dayDifference = timeDifference / (1000 * 60 * 60 * 24);

        return dayDifference;
    };

    // Cek apakah TLE lebih dari 10 hari
    const isTLEOutdated = (tleDate) => {
        return getDayDifference(tleDate) > 10;
    };

    // Fungsi untuk menutup peringatan
    const dismissWarning = () => {
        setWarningVisible(false);
    };

    const handleUpdateManualPasses = async () => {
        if (!manualObserver || !manualTLESource || !manualSatellite || !startTime || !endTime) {
            setErrorMessage("Please fill in all fields to search for passes.");
            return;
        }

        setIsUpdating(true);
        setErrorMessage("");

        try {
            const start = new Date(startTime);
            const end = new Date(endTime);
            if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
                setErrorMessage("Invalid start or end time. Ensure start is before end.");
                return;
            }

            const passes = await window.electronAPI.getSatellitePassesForObserver(
                manualSatellite,
                manualObserver,
                manualTLESource,
                start.toISOString(),
                end.toISOString()
            );

            if (passes.error) {
                setErrorMessage(`Error fetching satellite passes: ${passes.error}`);
            } else {
                setManualPasses(passes);
                console.log("Manual satellite passes updated:", passes);
            }
        } catch (error) {
            setErrorMessage(`Error fetching satellite passes: ${error.message}`);
        } finally {
            setIsUpdating(false);
        }
    };

    const closeErrorPopup = () => {
        setErrorMessage("");
    };

    return (
        <div className="max-h-[80vh] overflow-y-auto p-4">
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

            <div className="mb-4">
                <h3 className="text-md font-semibold mb-2">Search Mode</h3>
                <label className="flex items-center gap-2">
                    <input
                        type="radio"
                        name="searchMode"
                        value="current"
                        checked={searchMode === "current"}
                        onChange={() => setSearchMode("current")}
                        className="radio radio-primary"
                    />
                    Current Satellite
                </label>
                <label className="flex items-center gap-2 mt-2">
                    <input
                        type="radio"
                        name="searchMode"
                        value="manual"
                        checked={searchMode === "manual"}
                        onChange={() => setSearchMode("manual")}
                        className="radio radio-primary"
                    />
                    Find Another Satellite
                </label>
            </div>

            {searchMode === "current" && (
                <>
                    <h2 className="text-lg font-bold">
                        Satellite Passes of
                        <br /> {selectedSatellite} for {selectedObserver}
                    </h2>
                    <div className="flex flex-col">
                        <div
                            className={`text-xs mt-1 ${
                                isTLEOutdated(epochTLEDate) ? "text-red-600" : ""
                            }`}
                        >
                            {epochTLEDate ? `TLE Epoch: ${epochTLEDate}` : "No TLE data loaded"}
                        </div>
                        {isTLEOutdated(epochTLEDate) && selectedSatellite && warningVisible && (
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
                    <table className="w-full border-collapse border border-gray-300 text-xs mt-2">
                        <thead className="bg-blue-500 text-white sticky top-0">
                            <tr>
                                <th className="p-2 border border-gray-300">Pass</th>
                                <th className="p-2 border border-gray-300">AOS Time (UTC)</th>
                                <th className="p-2 border border-gray-300">Max Elevation</th>
                                <th className="p-2 border border-gray-300">LOS Time (UTC)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {passes.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center p-4 text-gray-500">
                                        No passes available
                                    </td>
                                </tr>
                            ) : (
                                passes.map((pass, index) => (
                                    <tr key={index} className="hover:bg-gray-100 transition-colors">
                                        <td className="p-2 border border-gray-300 text-center">
                                            {index + 1}
                                        </td>
                                        <td className="p-2 border border-gray-300 text-center">
                                            {
                                                new Date(pass.riseTime)
                                                    .toISOString()
                                                    .replace("T", " ")
                                                    .split(".")[0]
                                            }
                                        </td>
                                        <td className="p-2 border border-gray-300 text-center">
                                            {pass.maxElevation.toFixed(2)}°
                                        </td>
                                        <td className="p-2 border border-gray-300 text-center">
                                            {
                                                new Date(pass.setTime)
                                                    .toISOString()
                                                    .replace("T", " ")
                                                    .split(".")[0]
                                            }
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </>
            )}

            {searchMode === "manual" && (
                <div className="flex flex-col gap-2">
                    <h2 className="text-lg font-bold">Find Satellite Passes</h2>
                    <div>
                        <label className="text-sm font-semibold">Observer</label>
                        <select
                            className="select select-bordered select-sm w-full mt-1"
                            value={manualObserver}
                            onChange={(e) => setManualObserver(e.target.value)}
                        >
                            <option value="" disabled>
                                Select an observer
                            </option>
                            {observers.map((observer) => (
                                <option key={observer.name} value={observer.name}>
                                    {observer.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm font-semibold">Source Name</label>
                        <select
                            className="select select-bordered select-sm w-full mt-1"
                            value={manualTLESource}
                            onChange={(e) => {
                                setManualTLESource(e.target.value);
                                loadSatellitesFromSource(e.target.value);
                            }}
                        >
                            <option value="" disabled>
                                Select a TLE source
                            </option>
                            {tleSources.map((source) => (
                                <option key={source.name} value={source.name}>
                                    {source.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-sm font-semibold">Satellite Name</label>
                        <select
                            className="select select-bordered select-sm w-full mt-1"
                            value={manualSatellite}
                            onChange={(e) => {
                                const newSelectedSatellite = e.target.value;
                                setManualSatellite(newSelectedSatellite);
                                if (manualTLESource) {
                                    fetchEpochForManualSatellite(
                                        newSelectedSatellite,
                                        manualTLESource
                                    );
                                }
                            }}
                        >
                            <option value="" disabled>
                                Select a satellite
                            </option>
                            {satellites.map((satellite) => (
                                <option key={satellite} value={satellite}>
                                    {satellite}
                                </option>
                            ))}
                        </select>
                        <div className="flex flex-col">
                            <div
                                className={`text-xs mt-1 ${
                                    isTLEOutdated(newEpochTLEDate) ? "text-red-600" : ""
                                }`}
                            >
                                {newEpochTLEDate
                                    ? `TLE Epoch: ${newEpochTLEDate}`
                                    : "No TLE data loaded"}
                            </div>
                            {isTLEOutdated(newEpochTLEDate) &&
                                manualSatellite &&
                                warningVisible && (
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
                    <div>
                        <label className="text-sm font-semibold">Start Time (UTC)</label>
                        <input
                            type="datetime-local"
                            className="input input-bordered input-sm w-full mt-1"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="text-sm font-semibold">End Time (UTC)</label>
                        <input
                            type="datetime-local"
                            className="input input-bordered input-sm w-full mt-1"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                        />
                    </div>
                    <button
                        className="btn bg-blue-500 text-white btn-sm w-full mt-2"
                        onClick={handleUpdateManualPasses}
                        disabled={isUpdating}
                    >
                        {isUpdating ? "Updating..." : "Find Passes"}
                    </button>

                    {manualPasses.length > 0 && (
                        <>
                            <h2 className="text-lg font-bold">
                                Satellite Passes of
                                <br /> {manualSatellite} for {manualObserver}
                            </h2>
                            <table className="w-full border-collapse border border-gray-300 text-xs mt-2">
                                <thead className="bg-blue-500 text-white sticky top-0">
                                    <tr>
                                        <th className="p-2 border border-gray-300">Pass</th>
                                        <th className="p-2 border border-gray-300">
                                            AOS Time (UTC)
                                        </th>
                                        <th className="p-2 border border-gray-300">
                                            Max Elevation
                                        </th>
                                        <th className="p-2 border border-gray-300">
                                            LOS Time (UTC)
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {manualPasses.map((pass, index) => (
                                        <tr
                                            key={index}
                                            className="hover:bg-gray-100 transition-colors"
                                        >
                                            <td className="p-2 border border-gray-300 text-center">
                                                {index + 1}
                                            </td>
                                            <td className="p-2 border border-gray-300 text-center">
                                                {
                                                    new Date(pass.riseTime)
                                                        .toISOString()
                                                        .replace("T", " ")
                                                        .split(".")[0]
                                                }
                                            </td>
                                            <td className="p-2 border border-gray-300 text-center">
                                                {pass.maxElevation.toFixed(2)}°
                                            </td>
                                            <td className="p-2 border border-gray-300 text-center">
                                                {
                                                    new Date(pass.setTime)
                                                        .toISOString()
                                                        .replace("T", " ")
                                                        .split(".")[0]
                                                }
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default SatellitePasses;
