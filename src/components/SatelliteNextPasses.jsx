import React from "react";

const SatelliteNextPasses = ({ nextPass, timeToAOS, timeToLOS, isInRange }) => {
  return (
    <div>
      <h3>Next Satellite Pass</h3>
      {nextPass ? (
        <div>
          {/* Status Satelit */}
          <p>
            <strong>Status: </strong>
            {isInRange ? (
              <span style={{ color: "green", fontWeight: "bold" }}>📡 Tracking (In Range)</span>
            ) : (
              <span style={{ color: "red", fontWeight: "bold" }}>🛰️ Waiting for next pass</span>
            )}
          </p>

          {/* Waktu Menuju AOS */}
          <p>
            {isInRange ? (
              <strong>AOS Now</strong>
            ) : (
              <>
                <strong>{timeToAOS}</strong> to <strong>AOS Time:</strong> {new Date(nextPass.riseTime).toISOString().split("T")[1].split(".")[0]} UTC at AZ:{" "}
                {nextPass.riseAz.toFixed(2)}°, EL: {nextPass.riseEl.toFixed(2)}°
              </>
            )}
          </p>

          {/* Max Elevation */}
          <p>
            <strong>Max Elevation:</strong> {nextPass.maxElevation.toFixed(2)}° at {new Date(nextPass.maxElevationTime).toISOString().split("T")[1].split(".")[0]} UTC
          </p>

          {/* Waktu Menuju LOS */}
          <p>
            {isInRange ? (
              <>
                <strong>{timeToLOS}</strong> until <strong>LOS Time:</strong> {new Date(nextPass.setTime).toISOString().split("T")[1].split(".")[0]} UTC at AZ:{" "}
                {nextPass.setAz.toFixed(2)}°, EL: {nextPass.setEl.toFixed(2)}°
              </>
            ) : (
              <>
                <strong>{timeToLOS}</strong> to <strong>LOS Time:</strong> {new Date(nextPass.setTime).toISOString().split("T")[1].split(".")[0]} UTC at AZ:{" "}
                {nextPass.setAz.toFixed(2)}°, EL: {nextPass.setEl.toFixed(2)}°
              </>
            )}
          </p>
        </div>
      ) : (
        <p>No upcoming passes.</p>
      )}
    </div>
  );
};

export default SatelliteNextPasses;
