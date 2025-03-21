import { satelliteList } from "../constants/satelliteData";

const SatelliteSelector = ({ selectedSatellite, setSelectedSatellite }) => {
  return (
    <select value={selectedSatellite} onChange={(e) => setSelectedSatellite(e.target.value)}>
      {satelliteList.map((sat) => (
        <option key={sat.name} value={sat.name}>
          {sat.name}
        </option>
      ))}
    </select>
  );
};

export default SatelliteSelector;
