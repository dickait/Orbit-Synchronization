const ManualTrackingMode = ({ manualAzimuth, setManualAzimuth, manualElevation, setManualElevation, isConnected, sendCommand, setCommandSent }) => {
  const handleCommand = async () => {
    if (!isConnected) return;

    setCommandSent("⌛ Sending..."); // Status sementara

    try {
      await sendCommand();
      setTimeout(() => {
        setCommandSent(`✅ AZ${Math.round(manualAzimuth)} EL${Math.round(manualElevation)} C2`);
      }, 500); // Simulasi delay sebelum tampilkan hasil
    } catch (error) {
      setCommandSent("❌ Error sending command");
    }
  };

  return (
    <div style={{ textAlign: "center", padding: "10px", border: "1px solid #ccc", borderRadius: "8px", marginTop: "10px" }}>
      <h3>Manual Tracking Mode</h3>

      <div style={{ marginBottom: "10px" }}>
        <label style={{ marginRight: "10px" }}>Azimuth (°):</label>
        <input
          type="text"
          value={manualAzimuth}
          onChange={(e) => setManualAzimuth(parseFloat(e.target.value) || 0)}
          min="0"
          max="360"
          style={{ width: "60px", textAlign: "center" }}
        />
      </div>

      <div style={{ marginBottom: "10px" }}>
        <label style={{ marginRight: "10px" }}>Elevation (°):</label>
        <input
          type="text"
          value={manualElevation}
          onChange={(e) => setManualElevation(parseFloat(e.target.value) || 0)}
          min="0"
          max="90"
          style={{ width: "60px", textAlign: "center" }}
        />
      </div>

      {isConnected ? <button onClick={handleCommand}>Set Position</button> : <p>Connect to the serial port to send commands.</p>}
    </div>
  );
};

export default ManualTrackingMode;
