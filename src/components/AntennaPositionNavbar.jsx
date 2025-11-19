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
    azimuthOffset = 0,
}) => {
    // Actual values
    let actualAzimuth = "N/A";
    if (!isNaN(currentAzimuth)) {
        const rawAz = parseFloat(currentAzimuth);
        // Don't add azimuthOffset to rawAz because the device reports absolute azimuth (e.g. 366)
        const extendedAz = rawAz;
        const normalizedAz = ((rawAz % 360) + 360) % 360;
        if (azimuthOffset !== 0) {
            actualAzimuth = `${extendedAz.toFixed(0)}° (${normalizedAz.toFixed(0)}°)`;
        } else {
            actualAzimuth = `${extendedAz.toFixed(0)}°`;
        }
    }
    const actualElevation = isNaN(currentElevation) ? "N/A" : `${currentElevation}°`;

    // Compute target Azimuth
    let targetAzimuth = "N/A";
    let targetAzValue = 0;
    let hasTarget = false;

    if (isConnected) {
        if (trackingMode === "manual") {
            targetAzValue = manualAzimuth;
            hasTarget = true;
        } else if (!isInRange) {
            if (preparedPass && !isNaN(preparedAzimuth)) {
                targetAzValue = preparedAzimuth;
                hasTarget = true;
            }
        } else if (
            preparedPass ||
            (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
        ) {
            if (!isNaN(preparedAzimuth)) {
                targetAzValue = preparedAzimuth;
                hasTarget = true;
            }
        } else if (satellitePositionRef.current && !isNaN(satellitePositionRef.current.azimuth)) {
            targetAzValue = satellitePositionRef.current.azimuth;
            hasTarget = true;
        }

        if (hasTarget) {
            const extendedAz = targetAzValue + azimuthOffset;
            const normalizedAz = ((targetAzValue % 360) + 360) % 360;
            if (azimuthOffset !== 0) {
                targetAzimuth = `${Math.round(normalizedAz)}° (${Math.round(extendedAz)}°)`;
            } else {
                targetAzimuth = `${Math.round(extendedAz)}°`;
            }
        } else {
            targetAzimuth = "0°";
        }
    }

    // Compute target Elevation
    let targetElevation;
    if (isConnected) {
        if (trackingMode === "manual") {
            targetElevation = `${manualElevation.toFixed(0)}°`;
        } else if (!isInRange) {
            targetElevation =
                preparedPass && !isNaN(preparedElevation)
                    ? `${Math.round(preparedElevation)}°`
                    : "0°";
        } else if (
            preparedPass ||
            (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
        ) {
            targetElevation = !isNaN(preparedElevation)
                ? `${Math.round(preparedElevation)}°`
                : "0°";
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
            const azValue = hasTarget ? Math.round(targetAzValue + azimuthOffset) : 0;

            const elValue = !isNaN(
                isInRange
                    ? preparedPass ||
                      (satellitePositionRef.current && satellitePositionRef.current.elevation <= 0)
                        ? preparedElevation
                        : satellitePositionRef.current?.elevation
                    : preparedPass
                    ? preparedElevation
                    : 0
            )
                ? Math.round(
                      isInRange
                          ? preparedPass ||
                            (satellitePositionRef.current &&
                                satellitePositionRef.current.elevation <= 0)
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
