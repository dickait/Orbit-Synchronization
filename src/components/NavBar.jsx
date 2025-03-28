import React, { useState } from "react";
import AntennaPositionNavbar from "./AntennaPositionNavbar";
import SatelliteInfoNavbar from "./SatelliteInfoNavbar";
import SatelliteNextPassesNavbar from "./SatelliteNextPassesNavbar";
import ObserverManager from "./ObserverManager";
import SatelliteManager from "./SatelliteManager";
import AntennaManager from "./AntennaManager";

const NavBar = ({
    currentAzimuth,
    currentElevation,
    trackingMode,
    satellitePositionRef,
    manualAzimuth,
    manualElevation,
    isConnected,
    preparedPass,
    preparedAzimuth,
    preparedElevation,
    isInRange,
    commandSent,
    satellitePosition,
    nextPass,
    timeToAOS,
    timeToLOS,
    selectedObserver,
    setSelectedObserver,
    selectedSatellite,
    setSelectedSatellite,
    observers,
    newObserver,
    setNewObserver,
    editObserver,
    setEditObserver,
    handleAddObserver,
    handleUpdateObserver,
    handleEditObserver,
    handleDeleteObserver,
    satellites,
    tleSources,
    newTLESource,
    setNewTLESource,
    editTLESource,
    setEditTLESource,
    selectedTLESource,
    setSelectedTLESource,
    handleAddTLESource,
    handleUpdateTLESource,
    handleEditTLESource,
    handleDeleteTLESource,
    loadSatellitesFromSource,
    notification,
    epochTLEDate,
    ports,
    selectedPortRef,
    setIsConnected,
    isConnecting,
    setIsConnecting,
    setErrorMessage,
    setTrackingMode,
    sendCommandManual,
    setCommandSent,
    setManualAzimuth,
    setManualElevation,
    handleUpdateTLE,
    setNotification,
    setEpochTLEDate,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
    setTleUpdateTrigger,
}) => {
    const [showTabs, setShowTabs] = useState(false);

    return (
        <div className="relative w-full flex flex-col z-50">
            <nav className="navbar bg-base-200 shadow-lg border-t border-gray-300 p-2">
                <div className="flex flex-row items-center justify-between w-full">
                    <div className="flex justify-center w-4/12">
                        <AntennaPositionNavbar
                            currentAzimuth={currentAzimuth}
                            currentElevation={currentElevation}
                            trackingMode={trackingMode}
                            satellitePositionRef={satellitePositionRef}
                            manualAzimuth={manualAzimuth}
                            manualElevation={manualElevation}
                            isConnected={isConnected}
                            preparedPass={preparedPass}
                            preparedAzimuth={preparedAzimuth}
                            preparedElevation={preparedElevation}
                            isInRange={isInRange}
                            commandSent={commandSent}
                        />
                    </div>
                    <div className="flex justify-center w-4/12">
                        <SatelliteInfoNavbar satellitePosition={satellitePosition} />
                    </div>
                    <div className="flex justify-center w-4/12">
                        <SatelliteNextPassesNavbar
                            nextPass={nextPass}
                            timeToAOS={timeToAOS}
                            timeToLOS={timeToLOS}
                            isInRange={isInRange}
                        />
                    </div>
                    <div className="flex justify-center w-1/12 relative z-50">
                        <button
                            className={`btn text-white py-2 px-4 rounded transition-all duration-300 ${
                                showTabs ? "bg-blue-600" : "bg-[#1A77F2]"
                            } hover:bg-[#1565C0]`}
                            onClick={() => {
                                setShowTabs((prev) => !prev);
                            }}
                            id="config-toggle"
                        >
                            Config {showTabs ? "⬇️" : "⬆️"}
                        </button>
                    </div>
                </div>
            </nav>

            <div
                className={`config-panel absolute bottom-full left-0 w-full bg-base-100 shadow-lg border-t border-gray-300 transition-all duration-400 ease-in-out overflow-hidden z-40 ${
                    showTabs ? "h-[calc(33vh-4rem)] opacity-100" : "h-0 opacity-0"
                }`}
            >
                <div className="tabs tabs-border">
                    <input
                        type="radio"
                        name="config_tabs"
                        className="tab"
                        aria-label="Antenna"
                        defaultChecked
                    />
                    <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
                        <AntennaManager
                            ports={ports}
                            selectedPortRef={selectedPortRef}
                            isConnected={isConnected}
                            setIsConnected={setIsConnected}
                            isConnecting={isConnecting}
                            setIsConnecting={setIsConnecting}
                            setErrorMessage={setErrorMessage}
                            trackingMode={trackingMode}
                            setTrackingMode={setTrackingMode}
                            manualAzimuth={manualAzimuth}
                            setManualAzimuth={setManualAzimuth}
                            manualElevation={manualElevation}
                            setManualElevation={setManualElevation}
                            sendCommandManual={sendCommandManual}
                            setCommandSent={setCommandSent}
                        />
                    </div>

                    <input type="radio" name="config_tabs" className="tab" aria-label="Observer" />
                    <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
                        <ObserverManager
                            observers={observers}
                            selectedObserver={selectedObserver}
                            setSelectedObserver={setSelectedObserver}
                            newObserver={newObserver}
                            setNewObserver={setNewObserver}
                            editObserver={editObserver}
                            setEditObserver={setEditObserver}
                            handleAddObserver={handleAddObserver}
                            handleUpdateObserver={handleUpdateObserver}
                            handleEditObserver={handleEditObserver}
                            handleDeleteObserver={handleDeleteObserver}
                        />
                    </div>

                    <input type="radio" name="config_tabs" className="tab" aria-label="Satellite" />
                    <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
                        <SatelliteManager
                            tleSources={tleSources}
                            newTLESource={newTLESource}
                            setNewTLESource={setNewTLESource}
                            editTLESource={editTLESource}
                            setEditTLESource={setEditTLESource}
                            selectedTLESource={selectedTLESource}
                            setSelectedTLESource={setSelectedTLESource}
                            satellites={satellites}
                            selectedSatellite={selectedSatellite}
                            setSelectedSatellite={setSelectedSatellite}
                            handleAddTLESource={handleAddTLESource}
                            handleUpdateTLESource={handleUpdateTLESource}
                            handleEditTLESource={handleEditTLESource}
                            handleDeleteTLESource={handleDeleteTLESource}
                            loadSatellitesFromSource={loadSatellitesFromSource}
                            epochTLEDate={epochTLEDate}
                            handleUpdateTLE={handleUpdateTLE}
                            setNotification={setNotification}
                            notification={notification}
                            setEpochTLEDate={setEpochTLEDate}
                            fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                            fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                            setTleUpdateTrigger={setTleUpdateTrigger}
                        />
                    </div>

                    <input type="radio" name="config_tabs" className="tab" aria-label="Settings" />
                    <div className="tab-content bg-base-100 p-4 rounded-lg">
                        <h3 className="text-lg font-bold">Settings</h3>
                        <p>Settings content goes here.</p>
                    </div>
                </div>
            </div>

            {notification && (
                <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded shadow-lg animate-fade-in-out">
                    {notification}
                </div>
            )}
        </div>
    );
};

export default NavBar;
