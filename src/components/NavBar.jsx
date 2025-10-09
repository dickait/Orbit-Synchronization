import React, { useState } from "react";
import AntennaPositionNavbar from "./AntennaPositionNavbar";
import SatelliteInfoNavbar from "./SatelliteInfoNavbar";
import SatelliteNextPassesNavbar from "./SatelliteNextPassesNavbar";
import ObserverManager from "./ObserverManager";
import SatelliteManager from "./SatelliteManager";
import AntennaManager from "./AntennaManager";
import LicenseActivation from "./LicenseActivation";
import OrSyncIcon from "../assets/orsync-icon.png";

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
    setPorts,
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
    baudRate,
    setBaudRate,
    licenseInfo,
    resetAzimuthTracking,
}) => {
    const [showTabs, setShowTabs] = useState(false);
    const [showLicenseActivation, setShowLicenseActivation] = useState(false);

    return (
        <div className="w-full flex flex-col z-50">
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
                            Setup {showTabs ? "⬇️" : "⬆️"}
                        </button>
                    </div>
                </div>
            </nav>

            <div
                className={`config-panel bg-base-100 shadow-lg border-t border-gray-300 transition-all duration-300 ease-in-out overflow-hidden z-40 ${
                    showTabs ? "h-58 opacity-100" : "h-0 opacity-0"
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
                            setPorts={setPorts}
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
                            baudRate={baudRate}
                            setBaudRate={setBaudRate}
                            resetAzimuthTracking={resetAzimuthTracking}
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
                            licenseInfo={licenseInfo}
                        />
                    </div>

                    <input type="radio" name="config_tabs" className="tab" aria-label="About" />
                    <div className="tab-content bg-base-100 pl-4 pr-4 rounded-lg text-sm">
                        <div className="grid grid-cols-1 md:grid-cols-[1.7fr_1.2fr_1fr_1.5fr] gap-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <img src={OrSyncIcon} alt="OrSync Icon" className="w-10 h-10" />
                                    <div>
                                        <h4 className="font-semibold text-lg">
                                            Orbit Synchronization (OrSync)
                                        </h4>
                                        <p className="text-sm">Version: v25.0.0</p>
                                    </div>
                                </div>
                                <div>
                                    <p>Developed by:</p>
                                    <p className="font-medium">
                                        Research Center for Satellite Technology
                                    </p>
                                    <p>National Research and Innovation Agency (BRIN), Indonesia</p>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    <p>© Copyright 2025 All Rights Reserved.</p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div>
                                    <h5 className="font-semibold mt-2">Contact Information</h5>
                                    <div className="space-y-2">
                                        <p className="text-sm">
                                            Technical Contact:{" "}
                                            <a
                                                href="mailto:dicka.ariptian.rahayu@brin.go.id"
                                                className="link link-primary"
                                            >
                                                dicka.ariptian.rahayu@brin.go.id
                                            </a>
                                        </p>
                                        <p className="text-sm">
                                            Website:{" "}
                                            <a
                                                href="https://www.brin.go.id"
                                                className="link link-primary"
                                            >
                                                www.brin.go.id
                                            </a>
                                        </p>
                                        <div className="pt-1">
                                            <p className="text-sm font-medium">Address:</p>
                                            <p className="text-sm">
                                                Gedung B.J. Habibie, Jl. M.H. Thamrin No. 8,
                                                <br />
                                                Jakarta Pusat 10340
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {/* License Information */}
                                <div className="mt-2">
                                    {licenseInfo ? (
                                        <>
                                            <h5 className="font-semibold text-green-600">
                                                LICENSED
                                            </h5>
                                            <div className="space-y-1 text-xs">
                                                <p>User: {licenseInfo.user_name}</p>
                                                {/* Capital in user_type */}
                                                <p>
                                                    Subscription type:{" "}
                                                    {licenseInfo.user_type
                                                        ? licenseInfo.user_type
                                                              .charAt(0)
                                                              .toUpperCase() +
                                                          licenseInfo.user_type.slice(1)
                                                        : "N/A"}
                                                </p>
                                                <p>
                                                    Valid Until:{" "}
                                                    {licenseInfo.valid_until
                                                        ? new Date(
                                                              licenseInfo.valid_until
                                                          ).toLocaleDateString()
                                                        : licenseInfo.user_name === "Free Trial"
                                                        ? "PROMOTION! "
                                                        : "Unlimited"}
                                                </p>
                                                <div className="space-y-1">
                                                    <p className="text-blue-600 font-medium cursor-pointer hover:underline">
                                                        <a href="mailto:dicka.ariptian.rahayu@brin.go.id?subject=License%20Purchase%20for%20OrSync&body=Dear%20BRIN%2C%0A%0AI%20would%20like%20to%20purchase%20a%20license%20for%20OrSync.%20Please%20provide%20me%20with%20the%20necessary%20details.%0A%0AThank%20you.%0A">
                                                            Buy license only $10 for 2 devices
                                                        </a>
                                                    </p>
                                                    <p
                                                        className="text-green-600 font-medium cursor-pointer hover:underline mt-1"
                                                        onClick={() =>
                                                            setShowLicenseActivation(true)
                                                        }
                                                    >
                                                        🔑 Activate License
                                                    </p>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <h5 className="font-semibold text-orange-600">
                                                UNLICENSED
                                            </h5>
                                            <div className="space-y-1 text-xs">
                                                <p className="text-orange-600 font-medium">
                                                    Limited Mode
                                                </p>
                                                {/* mailto link to purchase license */}
                                                <p className="text-blue-600 font-medium cursor-pointer hover:underline">
                                                    <a href="mailto:dicka.ariptian.rahayu@brin.go.id?subject=License%20Purchase%20for%20OrSync&body=Dear%20BRIN%2C%0A%0AI%20would%20like%20to%20purchase%20a%20license%20for%20OrSync.%20Please%20provide%20me%20with%20the%20necessary%20details.%0A%0AThank%20you.%0A">
                                                        Buy license only $10 for 2 devices
                                                    </a>
                                                </p>
                                                {/* Popup for activation */}
                                                <p
                                                    className="text-green-600 font-medium cursor-pointer hover:underline mt-1"
                                                    onClick={() => setShowLicenseActivation(true)}
                                                >
                                                    🔑 Activate License
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="mt-2">
                                    <span className="font-semibold ">Tools:</span>
                                    <p className="text-sm"> ARS Fox Delta ST12 Support</p>
                                </div>
                            </div>

                            <div className="space-y-2 border-l border-gray-200 pl-4">
                                <h5 className="font-semibold mt-2">Version History</h5>
                                <div className="text-xs space-y-2 max-h-35 overflow-y-auto pr-2">
                                    <div>
                                        <p className="font-medium sticky top-0 bg-white py-1 z-10">
                                            v25.0.0 (Current)
                                        </p>
                                        <ul className="list-disc pl-4 space-y-1 mt-1">
                                            <li>Initial public release</li>
                                            <li>Basic tracking functionality</li>
                                            <li>Observer, satellite, and antenna management</li>
                                            <li>TLE age warning</li>
                                            <li>Update TLE from source automatically</li>
                                            <li>Find satellite pass for observer</li>
                                            <li>Audio alert for Pre-pass, AOS, and LOS</li>
                                            <li>Move antenna for Pre-pass before AOS</li>
                                            <li>
                                                Move antenna to a specific azimuth/elevation
                                                manually
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {notification && (
                <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded shadow-lg animate-fade-in-out">
                    {notification}
                </div>
            )}

            {/* License Activation Modal */}
            {showLicenseActivation && (
                <LicenseActivation
                    onActivationSuccess={(data) => {
                        // Handle successful activation
                        setShowLicenseActivation(false);
                        // The parent App component should handle the license update
                        // This will be handled by the LicenseManager's callback
                        console.log("License activated successfully:", data);
                        // Optionally show success notification
                        setNotification("License activated successfully!");
                        setTimeout(() => setNotification(null), 3000);
                    }}
                    onSkip={() => {
                        // Handle skip activation - close modal
                        setShowLicenseActivation(false);
                    }}
                />
            )}
        </div>
    );
};
export default NavBar;
