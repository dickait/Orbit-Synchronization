const SatelliteInfoNavbar = ({ satellitePosition }) => {
    if (!satellitePosition) {
        return <span className="text-sm">Loading...</span>;
    }

    return (
        <div className="flex flex-col sm:flex-row justify-between w-full">
            {/* Kolom 1: Satellite Position */}
            <div className="flex flex-col items-center text-xs">
                <span className="font-bold">Satellite Position</span>
                <span>
                    <strong>Lat:</strong> {satellitePosition.satelliteLatitude.toFixed(2)}°{" "}
                    <strong>Lon:</strong> {satellitePosition.satelliteLongitude.toFixed(2)}°{" "}
                    <strong>Alt: </strong>
                    {satellitePosition.satelliteAltitude.toFixed(1)} km
                </span>
            </div>
            {/* Kolom 2: Relative to Observer */}
            <div className="flex flex-col items-center text-xs">
                <span className="font-bold">Relative to Observer</span>
                <span>
                    <strong>Az:</strong> {satellitePosition.azimuth.toFixed(1)}°{" "}
                    <strong>El:</strong> {satellitePosition.elevation.toFixed(1)}°{" "}
                    <strong>Range: </strong>
                    {Math.round(satellitePosition.range)} km
                </span>
            </div>
        </div>
    );
};

export default SatelliteInfoNavbar;
