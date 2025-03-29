import React from "react";

const ObserverManager = ({
    observers,
    selectedObserver,
    setSelectedObserver,
    newObserver,
    setNewObserver,
    editObserver,
    setEditObserver,
    handleAddObserver,
    handleUpdateObserver,
    handleEditObserver,
    handleDeleteObserver,
}) => {
    const selectedObserverObj = observers.find((obs) => obs.name === selectedObserver);

    return (
        <div className="grid grid-cols-3 gap-4 mt-2">
            {/* Column 1: Add/Edit */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">
                    {editObserver ? "Edit Observer" : "Add New Observer"}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-2">
                        <input
                            type="text"
                            placeholder="Name"
                            className="input input-bordered input-sm w-full"
                            value={newObserver.name}
                            onChange={(e) =>
                                setNewObserver({ ...newObserver, name: e.target.value })
                            }
                            {...(editObserver && { disabled: true })}
                        />
                        <input
                            type="number"
                            placeholder="Latitude"
                            className="input input-bordered input-sm w-full"
                            value={newObserver.latitude}
                            onChange={(e) =>
                                setNewObserver({ ...newObserver, latitude: e.target.value })
                            }
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <input
                            type="number"
                            placeholder="Longitude"
                            className="input input-bordered input-sm w-full"
                            value={newObserver.longitude}
                            onChange={(e) =>
                                setNewObserver({ ...newObserver, longitude: e.target.value })
                            }
                        />
                        <input
                            type="number"
                            placeholder="Altitude"
                            className="input input-bordered input-sm w-full"
                            value={newObserver.altitude}
                            onChange={(e) =>
                                setNewObserver({ ...newObserver, altitude: e.target.value })
                            }
                        />
                    </div>
                </div>
                <div className="mt-2 flex gap-2">
                    <button
                        className="btn bg-blue-500 text-white btn-sm flex-1"
                        onClick={(e) => {
                            e.stopPropagation();
                            editObserver ? handleUpdateObserver() : handleAddObserver();
                        }}
                    >
                        {editObserver ? "Save" : "Add"}
                    </button>
                    {editObserver && (
                        <button
                            className="btn btn-secondary btn-sm flex-1"
                            onClick={(e) => {
                                e.stopPropagation();
                                setEditObserver(null);
                                setNewObserver({
                                    name: "",
                                    latitude: "",
                                    longitude: "",
                                    altitude: "",
                                });
                            }}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </div>

            {/* Column 2: Observer List */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Observer List</h4>
                <div className="max-h-[150px] overflow-y-auto">
                    <ul className="list-disc">
                        {observers.map((obs) => (
                            <li
                                key={obs.name}
                                className="flex justify-between items-center pb-1 pr-1 text-sm"
                            >
                                <span>
                                    {obs.name} ({obs.latitude}, {obs.longitude}, {obs.altitude})
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        className="btn btn-sm btn-warning"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleEditObserver(obs);
                                        }}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="btn btn-sm btn-error"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteObserver(obs.name);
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

            {/* Column 3: Dropdown + Details */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Select Observer</h4>
                <select
                    className="select select-bordered select-sm mb-2 w-full cursor-pointer"
                    value={selectedObserver}
                    onChange={(e) => setSelectedObserver(e.target.value)}
                >
                    <option value="" disabled>
                        Select Observer
                    </option>
                    {observers.map((obs) => (
                        <option key={obs.name} value={obs.name}>
                            {obs.name}
                        </option>
                    ))}
                </select>

                {selectedObserverObj ? (
                    <div className="p-2 border border-gray-300 rounded text-sm">
                        <p>Name: {selectedObserverObj.name}</p>
                        <p>Latitude: {selectedObserverObj.latitude}</p>
                        <p>Longitude: {selectedObserverObj.longitude}</p>
                        <p>Altitude: {selectedObserverObj.altitude}</p>
                    </div>
                ) : (
                    <div className="text-gray-500 italic">No observer selected</div>
                )}
            </div>
        </div>
    );
};

export default ObserverManager;
