// SatelliteSelector.jsx
const SatelliteSelector = ({ satellites, selectedSatellite, setSelectedSatellite }) => {
    return (
        <select value={selectedSatellite} onChange={(e) => setSelectedSatellite(e.target.value)}>
            {satellites.map((sat) => (
                <option key={sat} value={sat}>
                    {sat}
                </option>
            ))}
        </select>
    );
};

export default SatelliteSelector;
