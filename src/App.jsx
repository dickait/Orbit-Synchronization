import { useState, useEffect } from "react";

function App() {
    const [ports, setPorts] = useState([]);
    const [selectedPort, setSelectedPort] = useState("");
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        // Load available ports on mount
        window.electronAPI.listPorts().then((ports) => setPorts(ports));
    }, []);

    const toggleConnection = async () => {
        if (!connected) {
            const result = await window.electronAPI.connectPort(selectedPort);
            if (result.success) {
                setConnected(true);
                alert(result.message);
            } else {
                alert(result.message);
            }
        } else {
            const result = await window.electronAPI.disconnectPort();
            if (result.success) {
                setConnected(false);
                alert(result.message);
            } else {
                alert(result.message);
            }
        }
    };

    return (
        <div>
            <h1>SATPC BRIN</h1>
            <label htmlFor="port-dropdown">Select Port:</label>
            <select
                id="port-dropdown"
                value={selectedPort}
                onChange={(e) => setSelectedPort(e.target.value)}
            >
                <option value="">--Select a port--</option>
                {ports.map((port) => (
                    <option key={port.path} value={port.path}>
                        {port.path} ({port.manufacturer || "Unknown"})
                    </option>
                ))}
            </select>
            <button onClick={toggleConnection}>{connected ? "Disconnect" : "Connect"}</button>
        </div>
    );
}

export default App;
