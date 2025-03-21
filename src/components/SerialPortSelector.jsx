import { useState, useEffect } from "react";

const SerialPortSelector = () => {
  const [ports, setPorts] = useState([]);
  const [selectedPort, setSelectedPort] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // ✅ Ambil daftar port saat komponen dimount
    const fetchPorts = async () => {
      const availablePorts = await window.electronAPI.getSerialPorts();
      setPorts(availablePorts);
    };
    fetchPorts();
  }, []);

  // ✅ Fungsi untuk menghubungkan ke port serial
  const connectToPort = async () => {
    if (isConnected) {
      await window.electronAPI.disconnectSerialPort();
      setIsConnected(false);
    } else {
      await window.electronAPI.openSerialPort(selectedPort);
      setIsConnected(true);
    }
  };

  return (
    <div>
      <label>Select Serial Port:</label>
      <select value={selectedPort} onChange={(e) => setSelectedPort(e.target.value)}>
        {ports.map((port) => (
          <option key={port.path} value={port.path}>
            {port.path} ({port.manufacturer})
          </option>
        ))}
      </select>

      <button onClick={connectToPort}>{isConnected ? "Disconnect" : "Connect"}</button>
    </div>
  );
};

export default SerialPortSelector;
