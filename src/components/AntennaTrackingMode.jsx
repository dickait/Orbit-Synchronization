const AntennaTrackingMode = ({ trackingMode, setTrackingMode }) => {
  return (
    <div>
      <h3>Antenna Tracking Mode</h3>
      <button
        onClick={() => setTrackingMode("auto")}
        style={{
          backgroundColor: trackingMode === "auto" ? "green" : "gray",
          color: "white",
          padding: "10px",
          margin: "5px",
          border: "none",
          cursor: "pointer",
        }}
      >
        Auto Tracking
      </button>

      <button
        onClick={() => setTrackingMode("manual")}
        style={{
          backgroundColor: trackingMode === "manual" ? "green" : "gray",
          color: "white",
          padding: "10px",
          margin: "5px",
          border: "none",
          cursor: "pointer",
        }}
      >
        Manual Control
      </button>
    </div>
  );
};

export default AntennaTrackingMode;
