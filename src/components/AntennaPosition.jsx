import { useState, useEffect } from "react";

const AntennaPosition = ({
  currentAzimuth,
  currentElevation,
  trackingMode,
  satellitePositionRef,
  manualAzimuth,
  manualElevation,
  isConnected,
  preparedPass,
  preparedAzimuth,
  preparedElevation,
  isInRange,
  commandSent, // Tambahkan prop ini agar bisa menerima status command dari parent
}) => {
  return (
    <div>
      <h3>Antenna Position</h3>
      <table border="1" style={{ margin: "auto", width: "50%" }}>
        <thead>
          <tr>
            <th></th>
            <th>Actual</th>
            <th>Target</th>
            <th>Command Sent</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <b>Azimuth</b>
            </td>
            <td>{isNaN(currentAzimuth) ? "N/A" : `${currentAzimuth}°`}</td>
            <td>
              {isConnected
                ? trackingMode === "manual"
                  ? `${manualAzimuth.toFixed(0)}°`
                  : !isInRange
                  ? preparedPass && !isNaN(preparedAzimuth)
                    ? `${Math.round(preparedAzimuth)}°`
                    : "0°"
                  : preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                  ? !isNaN(preparedAzimuth)
                    ? `${Math.round(preparedAzimuth)}°`
                    : "0°"
                  : !isNaN(satellitePositionRef.current?.azimuth)
                  ? `${Math.round(satellitePositionRef.current.azimuth)}°`
                  : "0°"
                : "N/A°"}
            </td>
            <td rowSpan="2">
              {isConnected ? (
                trackingMode === "manual" ? (
                  <span>{commandSent}</span> // Hanya berubah dalam mode manual
                ) : (
                  <span>
                    ✅ AZ
                    {!isNaN(
                      isInRange
                        ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                          ? preparedAzimuth
                          : satellitePositionRef.current.azimuth
                        : preparedPass
                        ? preparedAzimuth
                        : 0
                    )
                      ? Math.round(
                          isInRange
                            ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                              ? preparedAzimuth
                              : satellitePositionRef.current.azimuth
                            : preparedPass
                            ? preparedAzimuth
                            : 0
                        )
                      : "0"}
                    EL
                    {!isNaN(
                      isInRange
                        ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                          ? preparedElevation
                          : satellitePositionRef.current.elevation
                        : preparedPass
                        ? preparedElevation
                        : 0
                    )
                      ? Math.round(
                          isInRange
                            ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                              ? preparedElevation
                              : satellitePositionRef.current.elevation
                            : preparedPass
                            ? preparedElevation
                            : 0
                        )
                      : "0"}
                    C2
                  </span>
                )
              ) : (
                <span>❌ {isConnected ? "Out of range" : "Port not connected"}</span>
              )}
            </td>
            <td rowSpan="2">
              {isInRange ? (
                <span style={{ color: "green", fontWeight: "bold" }}>✅ In Range</span>
              ) : preparedPass ? (
                <span style={{ color: "blue", fontWeight: "bold" }}>⏳ Pre Pass</span>
              ) : (
                <span style={{ color: "red", fontWeight: "bold" }}>❌ Out of Range</span>
              )}
            </td>
          </tr>
          <tr>
            <td>
              <b>Elevation</b>
            </td>
            <td>{isNaN(currentElevation) ? "N/A" : `${currentElevation}°`}</td>
            <td>
              {isConnected
                ? trackingMode === "manual"
                  ? `${manualElevation.toFixed(0)}°`
                  : !isInRange
                  ? preparedPass && !isNaN(preparedElevation)
                    ? `${Math.round(preparedElevation)}°`
                    : "0°"
                  : preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                  ? !isNaN(preparedElevation)
                    ? `${Math.round(preparedElevation)}°`
                    : "0°"
                  : !isNaN(satellitePositionRef.current?.elevation)
                  ? `${Math.round(satellitePositionRef.current.elevation)}°`
                  : "0°"
                : "N/A°"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default AntennaPosition;
