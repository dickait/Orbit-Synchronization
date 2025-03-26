import React from "react";

const SatObsAntSideBar = ({
    ports,
    selectedPortRef,
    isConnected,
    setIsConnected,
    isConnecting,
    setIsConnecting,
    setErrorMessage,
    observers,
    selectedObserver,
    setSelectedObserver,
    tleSources,
    selectedTLESource,
    setSelectedTLESource,
    satellites,
    setSatellites,
    selectedSatellite,
    setSelectedSatellite,
    loadSatellitesFromSource,
    epochTLEDate,
}) => {
    // Fungsi untuk toggle koneksi serial port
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

    const handlePortChange = (e) => {
        selectedPortRef.current = e.target.value;
    };

    return (
        <div className="p-4 flex flex-col gap-4">
            {/* Serial Port Dropdown dan Tombol Connect */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Serial Port</h4>
                <select
                    className="select select-bordered select-sm w-full mb-2"
                    value={selectedPortRef.current || ""}
                    onChange={handlePortChange}
                    disabled={isConnected || isConnecting}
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
                <button
                    className="btn bg-blue-500 btn-sm w-full text-white"
                    onClick={toggleConnection}
                    disabled={isConnecting}
                >
                    {isConnecting ? "Connecting..." : isConnected ? "Disconnect" : "Connect"}
                </button>
            </div>

            {/* Observer Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Observer</h4>
                <select
                    className="select select-bordered select-sm w-full"
                    value={selectedObserver}
                    onChange={(e) => setSelectedObserver(e.target.value)}
                >
                    <option value="" disabled>
                        Select an observer
                    </option>
                    {observers && observers.length > 0 ? (
                        observers.map((observer) => (
                            <option key={observer.name} value={observer.name}>
                                {observer.name}
                            </option>
                        ))
                    ) : (
                        <option value="" disabled>
                            No observers available
                        </option>
                    )}
                </select>
            </div>

            {/* Satellite Source Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Satellite Source</h4>
                <select
                    className="select select-bordered select-sm w-full"
                    value={selectedTLESource}
                    onChange={(e) => {
                        setSelectedTLESource(e.target.value);
                        loadSatellitesFromSource(e.target.value); // Muat ulang satelit saat sumber berubah
                    }}
                >
                    <option value="" disabled>
                        Select a TLE source
                    </option>
                    {tleSources && tleSources.length > 0 ? (
                        tleSources.map((source) => (
                            <option key={source.name} value={source.name}>
                                {source.name}
                            </option>
                        ))
                    ) : (
                        <option value="" disabled>
                            No TLE sources available
                        </option>
                    )}
                </select>
            </div>

            {/* Satellite Name Dropdown */}
            <div>
                <h4 className="font-semibold mb-2 text-sm">Satellite Name</h4>
                <select
                    className="select select-bordered select-sm w-full"
                    value={selectedSatellite}
                    onChange={(e) => setSelectedSatellite(e.target.value)}
                >
                    <option value="" disabled>
                        Select a satellite
                    </option>
                    {satellites && satellites.length > 0 ? (
                        satellites.map((satellite) => (
                            <option key={satellite} value={satellite}>
                                {satellite}
                            </option>
                        ))
                    ) : (
                        <option value="" disabled>
                            No satellites available
                        </option>
                    )}
                </select>
                {epochTLEDate && <span className="text-xs">TLE Epoch: {epochTLEDate}</span>}
            </div>

            {/* Tombol Update TLE */}
            <button
                className="btn bg-blue-500 btn-sm w-full text-white"
                onClick={() => loadSatellitesFromSource(selectedTLESource)}
            >
                Update TLE
            </button>
        </div>
    );
};

export default SatObsAntSideBar;
