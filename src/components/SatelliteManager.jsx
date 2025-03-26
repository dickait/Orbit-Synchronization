import React, { useState, useEffect } from "react";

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
}) => {
    const [sourceTLEType, setSourceTLEType] = useState("link");
    const [isUpdating, setIsUpdating] = useState(false); // State untuk status pembaruan
    const [errorMessage, setErrorMessage] = useState(""); // State untuk pesan kesalahan

    const onAddTLESource = async () => {
        console.log("onAddTLESource: Adding new TLE source:", newTLESource);
        await handleAddTLESource();
        console.log(
            "onAddTLESource: TLE source added, no change to selectedTLESource or satellites"
        );
    };

    const handleUpdateTLE = async () => {
        if (!selectedTLESource) {
            console.log("No TLE source selected for update");
            setErrorMessage("Please select a TLE source to update.");
            return;
        }

        const source = tleSources.find((s) => s.name === selectedTLESource);
        if (!source || !source.url) {
            console.log("No valid URL found for source:", selectedTLESource);
            setErrorMessage(`No valid URL found for source: ${selectedTLESource}`);
            return;
        }

        setIsUpdating(true); // Mulai proses pembaruan, nonaktifkan tombol
        try {
            const result = await window.electronAPI.saveTLESource(source.name, source.url);
            if (result.success) {
                console.log("TLE updated successfully for:", selectedTLESource);
                await loadSatellitesFromSource(selectedTLESource); // Perbarui daftar satelit
            } else {
                console.log("Failed to update TLE:", result.error);
                setErrorMessage(result.error || "Failed to update TLE data.");
            }
        } catch (error) {
            console.error("Error updating TLE:", error);
            setErrorMessage(error.message || "An error occurred while updating TLE.");
        } finally {
            setIsUpdating(false); // Selesai, aktifkan kembali tombol
        }
    };

    // Fungsi untuk menutup notifikasi
    const closeErrorPopup = () => {
        setErrorMessage("");
    };

    return (
        <div className="grid grid-cols-[350px_auto_300px] gap-4 mt-2">
            {/* Popup Notifikasi */}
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

                        {sourceTLEType === "file" && !editTLESource && (
                            <input
                                type="file"
                                className="file-input file-input-bordered file-input-sm w-full"
                            />
                        )}

                        {sourceTLEType === "manual" && !editTLESource && (
                            <div className="flex flex-col gap-2 border border-gray-300 rounded p-3">
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full"
                                    placeholder="Satellite Name"
                                />
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full"
                                    placeholder="Line 1"
                                />
                                <input
                                    type="text"
                                    className="input input-bordered input-sm w-full"
                                    placeholder="Line 2"
                                />
                            </div>
                        )}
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
                                            className="btn btn-primary btn-sm"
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
                                        className="btn btn-primary btn-sm w-full"
                                        onClick={onAddTLESource}
                                    >
                                        Save
                                    </button>
                                )}
                            </>
                        )}
                        {sourceTLEType !== "link" && !editTLESource && (
                            <div className="text-gray-500 italic">
                                No additional options for {sourceTLEType}
                            </div>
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
                    <div className="text-sm items-center">
                        {epochTLEDate ? `TLE Epoch: ${epochTLEDate}` : "No TLE data loaded"}
                    </div>
                </div>

                <button
                    className="btn btn-primary btn-sm mt-2 w-full"
                    onClick={handleUpdateTLE}
                    disabled={isUpdating}
                >
                    {isUpdating ? "Updating..." : "Update TLE"}
                </button>
            </div>
        </div>
    );
};

export default SatelliteManager;
