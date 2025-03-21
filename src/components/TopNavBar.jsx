import React from "react";

const TopNavBar = ({ currentTime, epochTLE, timeToAOS, timeToLOS, selectedSatellite, selectedObserver, trackingMode, setTrackingMode, updateTLE, activeTab }) => {
  return (
    <div
      className={`fixed top-4 left-1/2 transform -translate-x-1/2 bg-white shadow-lg rounded-2xl px-8 py-4 z-40 flex flex-col gap-y-3 transition-all duration-300 ease-in-out ${
        activeTab ? "ml-[-160px]" : "ml-0"
      }`}
    >
      {/* Baris 1 */}
      <div className="grid grid-cols-[200px_200px_260px] items-center">
        <span className="text-sm font-semibold text-gray-600">⏰ {currentTime}</span>
        <span className="text-sm font-semibold text-gray-600">🛰 Sat: {selectedSatellite}</span>
        <span className="text-sm font-semibold text-gray-600">🔄 Epoch TLE: {epochTLE}</span>
      </div>

      {/* Baris 2 */}
      <div className="grid grid-cols-[200px_200px_260px] items-center">
        {/* Logic comparison langsung */}
        {timeToAOS !== "Now" ? (
          <span className="text-sm font-semibold text-gray-600">🕒 AOS: {timeToAOS}</span>
        ) : timeToLOS !== "Now" ? (
          <span className="text-sm font-semibold text-gray-600">🕒 LOS: {timeToLOS}</span>
        ) : (
          <span className="text-sm font-semibold text-gray-600">🕒 No Pass</span>
        )}

        {/* Observer */}
        <span className="text-sm font-semibold text-gray-600">📡 Obs: {selectedObserver}</span>

        {/* Update TLE & AutoTrack */}
        <div className="flex gap-x-2 justify-end">
          <button className="btn btn-xs bg-blue-500 text-white hover:bg-blue-700" onClick={updateTLE}>
            🔄 Update TLE
          </button>
          <select
            className={`select select-xs ${trackingMode === "auto" ? "bg-green-500 border-green-700" : "bg-red-500 border-red-700"} text-white`}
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
