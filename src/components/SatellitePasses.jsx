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
    licenseInfo,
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
    const [successMessage, setSuccessMessage] = useState(""); // State baru untuk pesan sukses
    const [newEpochTLEDate, setNewEpochTLEDate] = useState("");
    const [warningVisible, setWarningVisible] = useState(true);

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

    // Fungsi untuk memformat passes ke dalam string
    const formatPassesToString = (satellite, observer, tleDate, passList) => {
        if (!satellite || !observer || !tleDate || !passList || passList.length === 0) {
            return "No data available to copy.";
        }

        const passesByDate = {};
        passList.forEach((pass) => {
            // Pastikan semua waktu dalam UTC
            const riseDateUTC = new Date(pass.riseTime).toLocaleDateString("en-GB", {
                timeZone: "UTC",
                day: "2-digit",
                month: "short",
                year: "numeric",
            });

            if (!passesByDate[riseDateUTC]) {
                passesByDate[riseDateUTC] = [];
            }
            passesByDate[riseDateUTC].push(pass);
        });

        let output = `${satellite} at ${observer}\n`;
        output += `TLE Epoch: ${tleDate}\n\n`;

        Object.keys(passesByDate).forEach((date) => {
            output += `${date}\n`;
            output += "AOS - LOS UTC | Max Elevation\n";
            passesByDate[date].forEach((pass) => {
                const riseTime = new Date(pass.riseTime).toISOString().split("T")[1].split(".")[0];
                const setTime = new Date(pass.setTime).toISOString().split("T")[1].split(".")[0];
                const maxElevation = pass.maxElevation.toFixed(2).replace(".", ",");
                output += `${riseTime} - ${setTime} UTC | ${maxElevation}°\n`;
            });
            output += "\n";
        });

        return output.trim();
    };

    // Fungsi untuk menyalin ke clipboard
    const copyToClipboard = (mode) => {
        let textToCopy;
        if (mode === "current") {
            textToCopy = formatPassesToString(
                selectedSatellite,
                selectedObserver,
                epochTLEDate,
                passes
            );
        } else if (mode === "manual") {
            textToCopy = formatPassesToString(
                manualSatellite,
                manualObserver,
                newEpochTLEDate,
                manualPasses
            );
        }

        navigator.clipboard
            .writeText(textToCopy)
            .then(() => {
                console.log("Text copied to clipboard:", textToCopy);
                setSuccessMessage("Data copied to clipboard!"); // Gunakan successMessage
                setTimeout(() => setSuccessMessage(""), 3000); // Hilangkan pesan setelah 2 detik
            })
            .catch((error) => {
                setErrorMessage(`Failed to copy to clipboard: ${error.message}`);
            });
    };

    const closeErrorPopup = () => {
        setErrorMessage("");
    };

    const closeSuccessPopup = () => {
        setSuccessMessage("");
    };

    return (
        <div className="max-h-[75vh] overflow-y-auto p-4 relative">
            {/* License Restriction Overlay */}
            {!licenseInfo && (
                <div className="absolute inset-0 bg-gray-200 bg-opacity-90 flex items-center justify-center z-50 rounded">
                    <div className="text-center p-4">
                        <div className="text-4xl mb-2">🔒</div>
                        <h3 className="text-lg font-bold text-gray-700 mb-2">Feature Restricted</h3>
                        <p className="text-sm text-gray-600 mb-3">
                            Satellite Pass tracking is only available
                            <br />
                            in the licensed version.
                        </p>
                        <button
                            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm"
                            onClick={() => {
                                const aboutTab = document.querySelector(
                                    'input[aria-label="About"]'
                                );
                                if (aboutTab) {
                                    aboutTab.click();
                                    const configButton = document.getElementById("config-toggle");
                                    if (configButton && !configButton.textContent.includes("⬇️")) {
                                        configButton.click();
                                    }
                                }
                            }}
                        >
                            Buy License ($10)
                        </button>
                    </div>
                </div>
            )}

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

            {/* Popup Success */}
            {successMessage && (
                <div className="fixed inset-0 flex items-center justify-center bg-opacity-50 z-50">
                    <div className="bg-white p-4 rounded shadow-lg max-w-sm w-[300px]">
                        <h3 className="text-md font-semibold text-green-500">Success</h3>
                        <p className="text-sm mt-2">{successMessage}</p>
                        <button
                            className="btn btn-sm bg-green-500 mt-4 w-full text-white"
                            onClick={closeSuccessPopup}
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
                                <span>TLE is over 3 days old. Update recommended.</span>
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
                    <button
                        className="btn bg-green-500 text-white btn-sm w-full mt-2"
                        onClick={() => copyToClipboard("current")}
                        disabled={
                            !selectedSatellite ||
                            !selectedObserver ||
                            !passes ||
                            passes.length === 0
                        }
                    >
                        Copy to Clipboard
                    </button>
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
                                        <span>TLE is over 3 days old. Update recommended.</span>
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
                            <button
                                className="btn bg-green-500 text-white btn-sm w-full mt-2"
                                onClick={() => copyToClipboard("manual")}
                                disabled={
                                    !manualSatellite ||
                                    !manualObserver ||
                                    !manualPasses ||
                                    manualPasses.length === 0
                                }
                            >
                                Copy to Clipboard
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default SatellitePasses;
