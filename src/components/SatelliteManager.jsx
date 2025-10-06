import React, { useState, useEffect } from "react";
import LicenseRestrictedPopup from "./LicenseRestrictedPopup";

const SatelliteManager = ({
    tleSources,
    newTLESource,
    setNewTLESource,
    editTLESource,
    setEditTLESource,
    selectedTLESource,
    setSelectedTLESource,
    satellites,
    selectedSatellite,
    setSelectedSatellite,
    handleAddTLESource,
    handleUpdateTLESource,
    handleEditTLESource,
    handleDeleteTLESource,
    loadSatellitesFromSource,
    epochTLEDate,
    setEpochTLEDate,
    setNotification,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    setTleUpdateTrigger,
    licenseInfo, // Tambahkan prop licenseInfo
}) => {
    const [sourceTLEType, setSourceTLEType] = useState("link");
    const [isUpdating, setIsUpdating] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [showLicensePopup, setShowLicensePopup] = useState(false);

    const getDayDifference = () => {
        if (!epochTLEDate) return 0;

        const epochDate = new Date(epochTLEDate);
        const currentDate = new Date(); // Gunakan waktu saat ini dari sistem

        const timeDifference = currentDate - epochDate;
        const dayDifference = timeDifference / (1000 * 60 * 60 * 24);

        return dayDifference;
    };

    const isTLEOutdated = () => {
        return getDayDifference() > 10;
    };

    const onAddTLESource = async () => {
        console.log("onAddTLESource: Adding new TLE source:", newTLESource);
        await handleAddTLESource();
    };

    const handleUpdateTLE = async () => {
        // Check license first
        if (!licenseInfo) {
            setShowLicensePopup(true);
            return;
        }
        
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
                        setNotification(`TLE updated successfully. Epoch: ${newEpochTLEDate}`);
                        setTleUpdateTrigger((prev) => prev + 1);
                        console.log("Epoch TLE updated to:", newEpochTLEDate);

                        await fetchSatellitePositionForObserver();
                        await fetchSatellitePassesForObserver();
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
            setTimeout(() => setNotification(null), 3000);
        }
    };

    const closeErrorPopup = () => {
        setErrorMessage("");
    };

    const closeLicensePopup = () => {
        setShowLicensePopup(false);
    };

    return (
        <div className="grid grid-cols-[350px_auto_300px] gap-4 mt-2">
            {errorMessage && (
                <div className="fixed inset-0 flex items-center justify-center bg-opacity-50 z-50">
                    <div className="bg-white p-4 rounded shadow-lg max-w-sm w-full">
                        <h3 className="text-lg font-semibold text-red-600">Error</h3>
                        <p className="text-sm mt-2">{errorMessage}</p>
                        <button
                            className="btn btn-sm bg-blue-500 text-white mt-4 w-full"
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

            {/* Column 1: Add/Edit TLE Source */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">
                    {editTLESource ? "Edit TLE Source" : "Add TLE Source"}
                </h4>
                <div className="grid grid-cols-[100px_auto] gap-2">
                    <div className="flex flex-col gap-2">
                        <select
                            className="select select-bordered select-sm w-full"
                            value={sourceTLEType}
                            onChange={(e) => setSourceTLEType(e.target.value)}
                            disabled={editTLESource ? "disabled" : ""}
                        >
                            <option value="link">Link</option>
                            <option value="file" disabled>
                                File Upload
                            </option>
                            <option value="manual" disabled>
                                Manual
                            </option>
                        </select>
                    </div>
                    <div className="flex flex-col gap-2">
                        {sourceTLEType === "link" && (
                            <>
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full"
                                    placeholder="Source Name"
                                    value={newTLESource.name}
                                    onChange={(e) =>
                                        setNewTLESource({ ...newTLESource, name: e.target.value })
                                    }
                                    disabled={editTLESource}
                                />
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full"
                                    placeholder="URL TLE Link"
                                    value={newTLESource.url}
                                    onChange={(e) =>
                                        setNewTLESource({ ...newTLESource, url: e.target.value })
                                    }
                                />
                                {editTLESource ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            className="btn bg-blue-500 text-white btn-sm"
                                            onClick={() => {
                                                if (selectedTLESource) {
                                                    handleUpdateTLESource(selectedTLESource);
                                                }
                                            }}
                                        >
                                            Update
                                        </button>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => {
                                                setEditTLESource(null);
                                                setNewTLESource({ name: "", url: "" });
                                                setSourceTLEType("link");
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        className="btn bg-blue-500 text-white btn-sm w-full"
                                        onClick={onAddTLESource}
                                    >
                                        Save
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Column 2: TLE Source List */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">TLE Source List</h4>
                <div className="max-h-[150px] overflow-y-auto">
                    <ul className="list-disc">
                        {tleSources.map((source) => (
                            <li
                                key={source.name}
                                className="flex justify-between items-center pb-1 pr-1 text-sm"
                            >
                                <span>
                                    {source.name} ({source.url})
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        className="btn btn-sm btn-warning"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleEditTLESource(source);
                                        }}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="btn btn-sm btn-error"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteTLESource(source.name);
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Column 3: Select Satellite */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Select Satellite</h4>
                <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-[100px_auto] gap-2 items-center">
                        <p className="text-sm text-left">Source name:</p>
                        <select
                            className="select select-bordered select-sm w-full cursor-pointer"
                            value={selectedTLESource}
                            onChange={(e) => {
                                setSelectedTLESource(e.target.value);
                                loadSatellitesFromSource(e.target.value);
                            }}
                        >
                            <option value="" disabled>
                                Select Source
                            </option>
                            {tleSources.map((source) => (
                                <option key={source.name} value={source.name}>
                                    {source.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-[100px_auto] gap-2 items-center">
                        <p className="text-sm text-left">Satellite name:</p>
                        <select
                            className="select select-bordered select-sm w-full cursor-pointer"
                            value={selectedSatellite}
                            onChange={(e) => setSelectedSatellite(e.target.value)}
                        >
                            <option value="" disabled>
                                Select Satellite
                            </option>
                            {satellites.length === 0 ? (
                                <option value="" disabled>
                                    No satellites available
                                </option>
                            ) : (
                                satellites.sort().map((sat) => (
                                    <option key={sat} value={sat}>
                                        {sat}
                                    </option>
                                ))
                            )}
                        </select>
                    </div>
                    <div
                        className={`text-sm items-center ${isTLEOutdated() ? "text-red-600" : ""}`}
                    >
                        {epochTLEDate ? `TLE Epoch: ${epochTLEDate}` : "No TLE data loaded"}
                    </div>
                </div>
                <button
                    className={`btn btn-sm mt-2 w-full text-white ${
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
                    {!licenseInfo ? "🔒 Update TLE" : isUpdating ? "Updating..." : "Update TLE"}
                </button>
            </div>
        </div>
    );
};

export default SatelliteManager;
