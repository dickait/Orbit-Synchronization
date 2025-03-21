import { useEffect } from "react";

const SerialPortControl = ({ isConnected, setIsConnected, isConnecting, setIsConnecting, ports, setPorts, selectedPortRef, setErrorMessage }) => {
  useEffect(() => {
    const fetchSerialPorts = async () => {
      try {
        const availablePorts = await window.electronAPI.getSerialPorts();
        setPorts(availablePorts);
        if (!selectedPortRef.current && availablePorts.length > 0) {
          selectedPortRef.current = availablePorts[0].path;
        }
      } catch (error) {
        setErrorMessage(`Error fetching serial ports: ${error.message}`);
      }
    };

    fetchSerialPorts();
  }, []);

  const toggleConnection = async () => {
    setErrorMessage("");
    setIsConnecting(true);
    try {
      if (isConnected) {
        await window.electronAPI.disconnectSerialPort();
        setIsConnected(false);
      } else {
        if (!selectedPortRef.current) throw new Error("No serial port selected!");
        await window.electronAPI.openSerialPort(selectedPortRef.current);
        setIsConnected(true);
      }
    } catch (error) {
      setErrorMessage(`Serial port error: ${error.message}`);
      setIsConnected(false);
    }
    setIsConnecting(false);
  };

  return (
    <div>
      <h3>Serial Port Connection</h3>
      <label>Select Port: </label>
      <select value={selectedPortRef.current} onChange={(e) => (selectedPortRef.current = e.target.value)} disabled={isConnected}>
        {ports.map((port) => (
          <option key={port.path} value={port.path}>
            {port.path} - {port.manufacturer}
          </option>
        ))}
      </select>
      <button onClick={toggleConnection} disabled={isConnecting}>
        {isConnected ? "Disconnect" : isConnecting ? "Connecting..." : "Connect"}
      </button>
    </div>
  );
};

export default SerialPortControl;
