const SatelliteInfo = ({ satellitePosition }) => {
  return (
    <div className="p-4">
      {/* Section: Satellite Position */}
      <h3 className="text-xl font-bold mb-2">Satellite Position</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-sm">Latitude</p>
          <p className="font-semibold text-lg">{satellitePosition?.satelliteLatitude?.toFixed(4)}°</p>
        </div>
        <div>
          <p className="text-sm">Longitude</p>
          <p className="font-semibold text-lg">{satellitePosition?.satelliteLongitude?.toFixed(4)}°</p>
        </div>
        <div>
          <p className="text-sm">Altitude</p>
          <p className="font-semibold text-lg">{satellitePosition?.satelliteAltitude?.toFixed(2)} km</p>
        </div>
      </div>

      {/* Divider */}
      <div className="divider my-4"></div>

      {/* Section: Relative to Observer */}
      <h3 className="text-xl font-bold mb-2">Relative to Observer</h3>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-sm">Azimuth</p>
          <p className="font-semibold text-lg">{satellitePosition?.azimuth?.toFixed(2)}°</p>
        </div>
        <div>
          <p className="text-sm">Elevation</p>
          <p className="font-semibold text-lg">{satellitePosition?.elevation?.toFixed(2)}°</p>
        </div>
        <div>
          <p className="text-sm">Range</p>
          <p className="font-semibold text-lg">{satellitePosition?.range?.toFixed(2)} km</p>
        </div>
      </div>
    </div>
  );
};

export default SatelliteInfo;
