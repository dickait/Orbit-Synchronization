import { useEffect, useState } from "react";

const AntennaManager = ({
    ports,
    setPorts,
    selectedPortRef,
    isConnected,
    setIsConnected,
    isConnecting,
    setIsConnecting,
    setErrorMessage,
    trackingMode,
    setTrackingMode,
    manualAzimuth,
    setManualAzimuth,
    manualElevation,
    setManualElevation,
    sendCommandManual,
    setCommandSent,
}) => {
    const [notification, setNotification] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [baudRate, setBaudRate] = useState(9600); // State untuk baud rate, default 9600

    useEffect(() => {
        const fetchSerialPorts = async () => {
            if (!window.electronAPI || typeof window.electronAPI.getSerialPorts !== "function") {
                setNotification("Error: Serial port API not available");
                setTimeout(() => setNotification(null), 3000);
                return;
            }

            if (typeof setPorts !== "function") {
                setNotification("Error: Invalid setPorts function");
                setTimeout(() => setNotification(null), 3000);
                return;
            }

            try {
                const response = await window.electronAPI.getSerialPorts();
                const availablePorts = response.data || response;
                setPorts(availablePorts);
                if (!selectedPortRef.current && availablePorts.length > 0) {
                    selectedPortRef.current = availablePorts[0].path;
                }
            } catch (error) {
                setNotification(`Error fetching serial ports: ${error.message}`);
                setTimeout(() => setNotification(null), 3000);
            }
        };

        fetchSerialPorts();

        return () => {
            if (
                window.electronAPI &&
                typeof window.electronAPI.removeSerialDataListener === "function"
            ) {
                window.electronAPI.removeSerialDataListener();
            }
        };
    }, [setPorts, selectedPortRef]);

    const toggleConnection = async () => {
        if (isConnecting || isRefreshing) return;
        setNotification(null);
        setIsConnecting(true);
        try {
            if (isConnected) {
                await window.electronAPI.disconnectSerialPort();
                setIsConnected(false);
                setNotification("Disconnected successfully!");
            } else {
                if (!selectedPortRef.current) throw new Error("No serial port selected!");
                if (!baudRate || isNaN(baudRate) || baudRate <= 0)
                    throw new Error("Invalid baud rate!");
                await window.electronAPI.openSerialPort(selectedPortRef.current, baudRate); // Oper baud rate
                setIsConnected(true);
                setNotification("Connected successfully!");
            }
            setTimeout(() => setNotification(null), 3000);
        } catch (error) {
            setNotification(`Serial port error: ${error.message}`);
            setIsConnected(false);
            setTimeout(() => setNotification(null), 3000);
        } finally {
            setIsConnecting(false);
        }
    };

    const handlePortChange = (e) => {
        selectedPortRef.current = e.target.value;
    };

    const handleBaudRateChange = (e) => {
        const value = parseInt(e.target.value);
        setBaudRate(isNaN(value) ? "" : value); // Update state baud rate
    };

    const handleRefreshPorts = async () => {
        if (isConnecting || isRefreshing) return;
        setIsRefreshing(true);
        setNotification(null);

        if (!window.electronAPI || typeof window.electronAPI.getSerialPorts !== "function") {
            setNotification("Error: Serial port API not available");
            setIsRefreshing(false);
            setTimeout(() => setNotification(null), 3000);
            return;
        }

        if (typeof setPorts !== "function") {
            setNotification("Error: Invalid setPorts function");
            setIsRefreshing(false);
            setTimeout(() => setNotification(null), 3000);
            return;
        }

        try {
            const response = await window.electronAPI.getSerialPorts();
            const availablePorts = response.data || response;
            setPorts(availablePorts);
            if (!selectedPortRef.current && availablePorts.length > 0) {
                selectedPortRef.current = availablePorts[0].path;
            }
            setNotification("Serial ports refreshed successfully!");
            setTimeout(() => setNotification(null), 3000);
        } catch (error) {
            setNotification(`Error refreshing serial ports: ${error.message}`);
            setTimeout(() => setNotification(null), 3000);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleSendCommand = async () => {
        if (!isConnected) return;

        setCommandSent("⌛ Sending...");
        try {
            await sendCommandManual();
            setTimeout(() => {
                setCommandSent(
                    `✅ AZ${Math.round(manualAzimuth)} EL${Math.round(manualElevation)} C2`
                );
            }, 500);
        } catch (error) {
            setCommandSent("❌ Error sending command");
        }
    };

    return (
        <div className="grid grid-cols-3 gap-4 mt-2 relative">
            {/* Column 1: Serial Port Selection and Connect/Disconnect */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Serial Port Control</h4>
                <div className="flex gap-2">
                    <p className="text-sm text-gray-700 mb-2">Select Port and Set Baud Rate:</p>
                </div>
                <div className="flex gap-2">
                    <select
                        className="select select-bordered select-sm mb-2 w-1/2 cursor-pointer"
                        onChange={handlePortChange}
                        disabled={isConnected || isConnecting}
                        value={selectedPortRef.current || ""}
                    >
                        <option value="" disabled>
                            Select a port
                        </option>
                        {ports && ports.length > 0 ? (
                            ports.map((port) => (
                                <option key={port.path} value={port.path}>
                                    {port.path} {port.manufacturer ? `- ${port.manufacturer}` : ""}
                                </option>
                            ))
                        ) : (
                            <option value="" disabled>
                                No ports available
                            </option>
                        )}
                    </select>
                    <input
                        type="number"
                        value={baudRate}
                        onChange={handleBaudRateChange}
                        placeholder="Baud Rate"
                        className="input input-bordered input-sm w-1/2 text-center"
                        disabled={isConnected || isConnecting}
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        className="btn bg-gray-500 text-white btn-sm flex-1"
                        onClick={handleRefreshPorts}
                        disabled={isRefreshing || isConnecting}
                    >
                        {isRefreshing ? "Refreshing..." : "Refresh"}
                    </button>
                    <button
                        className="btn bg-blue-500 text-white btn-sm flex-1"
                        onClick={toggleConnection}
                        disabled={isConnecting || isRefreshing}
                    >
                        {isConnecting ? "Connecting..." : isConnected ? "Disconnect" : "Connect"}
                    </button>
                </div>
            </div>

            {/* Column 2: Tracking Mode Selection */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Tracking Mode</h4>
                <div className="form-control py-1">
                    <label className="label cursor-pointer">
                        <input
                            type="radio"
                            name="trackingMode"
                            value="auto"
                            checked={trackingMode === "auto"}
                            onChange={() => setTrackingMode("auto")}
                            className="radio radio-primary"
                        />
                        <span className="label-text mr-2 text-sm">Enable Tracking</span>
                    </label>
                    <label className="label cursor-pointer">
                        <input
                            type="radio"
                            name="trackingMode"
                            value="manual"
                            checked={trackingMode === "manual"}
                            onChange={() => setTrackingMode("manual")}
                            className="radio radio-primary"
                        />
                        <span className="label-text mr-2 text-sm">
                            Disable Tracking/Move Antenna
                        </span>
                    </label>
                </div>
            </div>

            {/* Column 3: Manual Control */}
            <div>
                {trackingMode === "manual" && (
                    <>
                        <h4 className="font-semibold mb-2 text-sm">Manual Control</h4>

                        <div className="grid grid-cols-[2fr_1fr] gap-4">
                            {/* LEFT COLUMN: Manual Inputs */}
                            <div>
                                <div className="grid grid-cols-[100px_auto] gap-2 items-center">
                                    <p className="text-sm text-left">Azimuth (°):</p>
                                    <input
                                        type="number"
                                        value={manualAzimuth}
                                        onChange={(e) =>
                                            setManualAzimuth(parseFloat(e.target.value) || 0)
                                        }
                                        min="0"
                                        max="360"
                                        className="input input-bordered input-sm w-full text-center"
                                    />
                                </div>

                                <div className="grid grid-cols-[100px_auto] gap-2 items-center mt-2">
                                    <label className="text-sm text-left">Elevation (°):</label>
                                    <input
                                        type="number"
                                        value={manualElevation}
                                        onChange={(e) =>
                                            setManualElevation(parseFloat(e.target.value) || 0)
                                        }
                                        min="0"
                                        max="90"
                                        className="input input-bordered input-sm w-full text-center"
                                    />
                                </div>

                                {isConnected ? (
                                    <button
                                        className="btn bg-blue-500 text-white btn-sm w-full mt-2"
                                        onClick={handleSendCommand}
                                    >
                                        Send Command
                                    </button>
                                ) : (
                                    <p className="text-sm text-red-700 mt-2">
                                        Connect to the serial port to send commands.
                                    </p>
                                )}
                            </div>

                            {/* RIGHT COLUMN: Quick Action Buttons */}
                            <div className="flex flex-col gap-2">
                                <button
                                    className="btn btn-sm bg-gray-300 text-black"
                                    onClick={() => sendSerialCommand("AZ0EL0")}
                                    disabled={!isConnected}
                                >
                                    Park (AZ0 EL0)
                                </button>

                                <button
                                    className="btn btn-sm bg-gray-300 text-black"
                                    onClick={() => sendSerialCommand("STOP")}
                                    disabled={!isConnected}
                                >
                                    Stop
                                </button>

                                <button
                                    className="btn btn-sm bg-gray-300 text-black"
                                    onClick={() => sendSerialCommand("HOME")}
                                    disabled={!isConnected}
                                >
                                    Home Position
                                </button>

                                {/* Tambahkan tombol lainnya kalau perlu */}
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Notification Popup */}
            {notification && (
                <div
                    className={`fixed top-4 right-4 px-4 py-2 rounded shadow-lg animate-fade-in-out z-50 ${
                        notification.includes("successfully") ? "bg-green-500" : "bg-red-500"
                    } text-white`}
                >
                    {notification}
                </div>
            )}
        </div>
    );
};

export default AntennaManager;
