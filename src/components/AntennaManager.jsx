import React, { useEffect, useState } from "react";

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

    useEffect(() => {
        const fetchSerialPorts = async () => {
            try {
                const availablePorts = await window.electronAPI.getSerialPorts();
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
    }, [setPorts, selectedPortRef]);

    const toggleConnection = async () => {
        setNotification(null);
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
            setNotification(`Serial port error: ${error.message}`);
            setIsConnected(false);
            setTimeout(() => setNotification(null), 3000);
        }
        setIsConnecting(false);
    };

    const handlePortChange = (e) => {
        selectedPortRef.current = e.target.value;
    };

    const handleSendCommand = async () => {
        if (!isConnected) return;

        setCommandSent("⌛ Sending..."); // Status sementara seperti di ManualTrackingMode

        try {
            await sendCommandManual();
            setTimeout(() => {
                setCommandSent(
                    `✅ AZ${Math.round(manualAzimuth)} EL${Math.round(manualElevation)} C2`
                );
            }, 500); // Simulasi delay seperti di ManualTrackingMode
        } catch (error) {
            setCommandSent("❌ Error sending command");
        }
    };

    return (
        <div className="grid grid-cols-3 gap-4 mt-2 relative">
            {/* Column 1: Serial Port Selection and Connect/Disconnect */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Serial Port Control</h4>
                <select
                    className="select select-bordered select-sm mb-2 w-full cursor-pointer"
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
                <div className="flex gap-2">
                    <button
                        className="btn bg-blue-500 text-white btn-sm flex-1"
                        onClick={toggleConnection}
                        disabled={isConnecting}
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
                        <span className="label-text mr-2 text-sm">Auto Track</span>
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
                        <span className="label-text mr-2 text-sm">Manual</span>
                    </label>
                </div>
            </div>

            {/* Column 3: Manual Control */}
            <div>
                {trackingMode === "manual" && (
                    <>
                        <h4 className="font-semibold mb-2 text-sm">Manual Control</h4>
                        <div className="grid grid-cols-[100px_auto] gap-2 items-center">
                            <p className="text-sm text-left">Source name:</p>
                            <input
                                type="number"
                                value={manualAzimuth}
                                onChange={(e) => setManualAzimuth(parseFloat(e.target.value) || 0)}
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
                    </>
                )}
            </div>

            {/* Notification Popup */}
            {notification && (
                <div className="fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded shadow-lg animate-fade-in-out z-50">
                    {notification}
                </div>
            )}
        </div>
    );
};

export default AntennaManager;
