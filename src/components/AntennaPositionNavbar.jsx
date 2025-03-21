// AntennaPositionNavbar.jsx
import React from "react";

const AntennaPositionNavbar = ({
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
  commandSent, // Status command dari parent
}) => {
  // Actual values
  const actualAzimuth = isNaN(currentAzimuth) ? "N/A" : `${currentAzimuth}°`;
  const actualElevation = isNaN(currentElevation) ? "N/A" : `${currentElevation}°`;

  // Compute target Azimuth
  let targetAzimuth;
  if (isConnected) {
    if (trackingMode === "manual") {
      targetAzimuth = `${manualAzimuth.toFixed(0)}°`;
    } else if (!isInRange) {
      targetAzimuth = preparedPass && !isNaN(preparedAzimuth) ? `${Math.round(preparedAzimuth)}°` : "0°";
    } else if (preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)) {
      targetAzimuth = !isNaN(preparedAzimuth) ? `${Math.round(preparedAzimuth)}°` : "0°";
    } else if (!isNaN(satellitePositionRef.current?.azimuth)) {
      targetAzimuth = `${Math.round(satellitePositionRef.current.azimuth)}°`;
    } else {
      targetAzimuth = "0°";
    }
  } else {
    targetAzimuth = "N/A";
  }

  // Compute target Elevation
  let targetElevation;
  if (isConnected) {
    if (trackingMode === "manual") {
      targetElevation = `${manualElevation.toFixed(0)}°`;
    } else if (!isInRange) {
      targetElevation = preparedPass && !isNaN(preparedElevation) ? `${Math.round(preparedElevation)}°` : "0°";
    } else if (preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)) {
      targetElevation = !isNaN(preparedElevation) ? `${Math.round(preparedElevation)}°` : "0°";
    } else if (!isNaN(satellitePositionRef.current?.elevation)) {
      targetElevation = `${Math.round(satellitePositionRef.current.elevation)}°`;
    } else {
      targetElevation = "0°";
    }
  } else {
    targetElevation = "N/A";
  }

  // Compute command display
  let commandDisplay;
  if (isConnected) {
    if (trackingMode === "manual") {
      commandDisplay = commandSent;
    } else {
      const azValue = !isNaN(
        isInRange
          ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
            ? preparedAzimuth
            : satellitePositionRef.current?.azimuth
          : preparedPass
          ? preparedAzimuth
          : 0
      )
        ? Math.round(
            isInRange
              ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                ? preparedAzimuth
                : satellitePositionRef.current?.azimuth
              : preparedPass
              ? preparedAzimuth
              : 0
          )
        : "0";
      const elValue = !isNaN(
        isInRange
          ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
            ? preparedElevation
            : satellitePositionRef.current?.elevation
          : preparedPass
          ? preparedElevation
          : 0
      )
        ? Math.round(
            isInRange
              ? preparedPass || (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                ? preparedElevation
                : satellitePositionRef.current?.elevation
              : preparedPass
              ? preparedElevation
              : 0
          )
        : "0";
      commandDisplay = `✅ AZ ${azValue}° EL ${elValue}° C2`;
    }
  } else {
    commandDisplay = `❌ ${isConnected ? "Out of range" : "Port not connected"}`;
  }

  // Compute status
  let statusText, statusColor;
  if (isInRange) {
    statusText = "✅ In Range";
    statusColor = "green";
  } else if (preparedPass) {
    statusText = "⏳ Pre Pass";
    statusColor = "blue";
  } else {
    statusText = "❌ Out of Range";
    statusColor = "red";
  }

  return (
    <div className="flex flex-row items-center justify-between w-full text-xs">
      {/* Column 1: Label */}
      <div className="w-3/12 flex flex-col items-center">
        <span className="font-bold">Antenna Pos</span>
        <span>Azimuth / Elevation</span>
      </div>
      {/* Column 2: Actual values */}
      <div className="w-2/12 flex flex-col items-center">
        <span className="font-bold">Actual</span>
        <span>
          {actualAzimuth} / {actualElevation}
        </span>
      </div>
      {/* Column 3: Target values */}
      <div className="w-2/12 flex flex-col items-center">
        <span className="font-bold">Target</span>
        <span>
          {targetAzimuth} / {targetElevation}
        </span>
      </div>
      {/* Column 4: Command Sent & Status */}
      <div className="w-5/12 flex flex-col items-center">
        <span className="font-bold">Cmd & Status</span>
        <span>{commandDisplay}</span>
        <span style={{ color: statusColor, fontWeight: "bold" }}>{statusText}</span>
      </div>
    </div>
  );
};

export default AntennaPositionNavbar;
