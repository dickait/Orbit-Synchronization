const SatelliteNextPassesNavbar = ({ nextPass, timeToAOS, timeToLOS, isInRange }) => {
    if (!nextPass) {
        return <p className="text-sm text-center">No upcoming passes.</p>;
    }

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between w-full pl-2 pr-2 text-xs">
            {/* Kolom 1: Status */}
            <div className="w-full sm:w-1/4 text-center">
                <p>
                    <strong>Status: </strong>
                    {isInRange ? (
                        <span className="text-green-600 font-bold">📡 Tracking (In Range)</span>
                    ) : (
                        <span className="text-red-600 font-bold">🛰️ Waiting for next pass</span>
                    )}
                </p>
            </div>
            {/* Kolom 2: AOS, Max Elevation, LOS */}
            <div className="w-full sm:w-3/4">
                <p className="text-center">
                    {isInRange ? (
                        <strong className="text-green-600">AOS Now</strong>
                    ) : (
                        <>
                            <strong>{timeToAOS}</strong> to <strong>AOS:</strong>{" "}
                            {new Date(nextPass.riseTime).toISOString().split("T")[1].split(".")[0]}{" "}
                            UTC <strong>Az:</strong> {nextPass.riseAz.toFixed(0)}°{" "}
                            <strong>El:</strong> {Math.round(nextPass.setEl) || 0}°
                        </>
                    )}
                </p>
                <p className="text-center">
                    <strong>Max Elevation:</strong> {nextPass.maxElevation.toFixed(2)}° at{" "}
                    {new Date(nextPass.maxElevationTime).toISOString().split("T")[1].split(".")[0]}{" "}
                    UTC
                </p>
                <p className="text-center">
                    {isInRange ? (
                        <>
                            <strong>{timeToLOS}</strong> until <strong>LOS:</strong>{" "}
                            {new Date(nextPass.setTime).toISOString().split("T")[1].split(".")[0]}{" "}
                            UTC <strong>Az:</strong> {nextPass.setAz.toFixed(0)}°{" "}
                            <strong>El:</strong> {Math.round(nextPass.setEl) || 0}°
                        </>
                    ) : (
                        <>
                            <strong>{timeToLOS}</strong> to <strong>LOS:</strong>{" "}
                            {new Date(nextPass.setTime).toISOString().split("T")[1].split(".")[0]}{" "}
                            UTC <strong>Az:</strong> {nextPass.setAz.toFixed(0)}°{" "}
                            <strong>El:</strong> {Math.round(nextPass.setEl) || 0}°
                        </>
                    )}
                </p>
            </div>
        </div>
    );
};

export default SatelliteNextPassesNavbar;
