import React from "react";

const SatelliteManager = ({
  sourceTLEType,
  setSourceTLEType,
  newTLESource,
  setNewTLESource,
  tleSources,
  selectedTLESource,
  setSelectedTLESource,
  satellites,
  selectedSatellite,
  setSelectedSatellite,
  handleSaveTLESource,
  loadSatellitesFromSource,
  handleDeleteTLESource,
  handleEditTLESource, // New prop for editing TLE sources
}) => {
  const selectedSourceObj = tleSources.find((source) => source.name === selectedTLESource);

  return (
    <div className="grid grid-cols-3 gap-4 mt-2">
      {/* Column 1: Add/Edit TLE Source */}
      <div>
        <h4 className="font-semibold mb-2 text-sm">Add/Edit TLE Source</h4>
        <div className="grid grid-cols-[125px_auto] gap-2">
          <div className="flex flex-col gap-2">
            <select className="select select-bordered select-sm w-full" value={sourceTLEType} onChange={(e) => setSourceTLEType(e.target.value)}>
              <option value="link">Link</option>
              <option value="file">File Upload</option>
              <option value="manual">Manual Entry</option>
            </select>

            {sourceTLEType === "file" && <input type="file" className="file-input file-input-bordered file-input-sm w-full" />}

            {sourceTLEType === "manual" && (
              <div className="flex flex-col gap-2 border border-gray-300 rounded p-3">
                <input type="text" className="input input-bordered input-sm w-full" placeholder="Satellite Name" />
                <input type="text" className="input input-bordered input-sm w-full" placeholder="Line 1" />
                <input type="text" className="input input-bordered input-sm w-full" placeholder="Line 2" />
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
                  onChange={(e) => setNewTLESource({ ...newTLESource, name: e.target.value })}
                />
                <input
                  type="text"
                  className="input input-bordered input-sm w-full"
                  placeholder="URL TLE Link"
                  value={newTLESource.link}
                  onChange={(e) => setNewTLESource({ ...newTLESource, link: e.target.value })}
                />
                <button className="btn btn-primary btn-sm" onClick={handleSaveTLESource}>
                  Save
                </button>
              </>
            )}
            {sourceTLEType !== "link" && <div className="text-gray-500 italic">No additional options for {sourceTLEType}</div>}
          </div>
        </div>
      </div>

      {/* Column 2: TLE Source List */}
      <div>
        <h4 className="font-semibold mb-2 text-sm">TLE Source List</h4>
        <div className="max-h-[150px] overflow-y-auto">
          <ul className="list-disc">
            {tleSources.map((source) => (
              <li key={source.name} className="flex justify-between items-center pb-1 pr-1 text-sm">
                <span>
                  {source.name} ({source.link})
                </span>
                <div className="flex gap-2">
                  <button
                    className="btn btn-sm btn-warning"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditTLESource(source); // Pass the entire source object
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
            <select className="select select-bordered select-sm w-full cursor-pointer" value={selectedSatellite} onChange={(e) => setSelectedSatellite(e.target.value)}>
              <option value="" disabled>
                Select Satellite
              </option>
              {satellites.sort().map((sat) => (
                <option key={sat} value={sat}>
                  {sat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          className="btn btn-primary btn-sm mt-2 w-full"
          onClicks={() => {
            if (selectedTLESource) {
              loadSatellitesFromSource(selectedTLESource);
            }
          }}
        >
          Update TLE123
        </button>
      </div>
    </div>
  );
};

export default SatelliteManager;
