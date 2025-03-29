import React from "react";
import SatellitePasses from "./SatellitePasses";
import SatObsAntSideBar from "./SatObsAntSideBar";

const TabsSidebar = ({
    passes,
    selectedSatellite,
    activeTab,
    setActiveTab,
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
    loadSatellitesFromSource,
    setSelectedSatellite,
    epochTLEDate,
    setEpochTLEDate,
    fetchSatellitePositionForObserver,
    fetchSatellitePassesForObserver,
}) => {
    const tabs = [
        {
            id: "tab1",
            label: "Sat. and Obs.",
            content: (
                <SatObsAntSideBar
                    ports={ports}
                    selectedPortRef={selectedPortRef}
                    isConnected={isConnected}
                    setIsConnected={setIsConnected}
                    isConnecting={isConnecting}
                    setIsConnecting={setIsConnecting}
                    setErrorMessage={setErrorMessage}
                    observers={observers}
                    selectedObserver={selectedObserver}
                    setSelectedObserver={setSelectedObserver}
                    tleSources={tleSources}
                    selectedTLESource={selectedTLESource}
                    setSelectedTLESource={setSelectedTLESource}
                    satellites={satellites}
                    selectedSatellite={selectedSatellite}
                    setSelectedSatellite={setSelectedSatellite}
                    setSatellites={setSatellites}
                    loadSatellitesFromSource={loadSatellitesFromSource}
                    epochTLEDate={epochTLEDate}
                    fetchSatellitePositionForObserver={fetchSatellitePositionForObserver}
                    fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                    setEpochTLEDate={setEpochTLEDate}
                />
            ),
        },
        {
            id: "tab2",
            label: "Satellite Pass",
            content: (
                <SatellitePasses
                    passes={passes}
                    selectedSatellite={selectedSatellite}
                    selectedObserver={selectedObserver}
                    observers={observers}
                    tleSources={tleSources}
                    satellites={satellites}
                    loadSatellitesFromSource={loadSatellitesFromSource}
                    fetchSatellitePassesForObserver={fetchSatellitePassesForObserver}
                    epochTLEDate={epochTLEDate}
                />
            ),
        },
    ];

    const toggleTab = (id) => {
        setActiveTab((prev) => (prev === id ? null : id));
    };

    return (
        <div>
            <div
                className={`fixed top-1/2 right-0 h-[82vh] transform -translate-y-1/2 transition-all duration-300 ease-in-out flex flex-col gap-y-20 z-50 ${
                    activeTab ? "right-86" : "right-0"
                }`}
            >
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => toggleTab(tab.id)}
                        className={`btn btn-sm border-black-300 z-50 rotate-270 origin-bottom-right transition-all duration-300 ease-in-out 
            ${activeTab === tab.id ? "btn-warning" : "bg-blue-500"} text-white py-2 px-4`}
                    >
                        <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            <div
                className={`fixed top-10 right-0 h-[82vh] w-86 bg-base-100 border border-gray-300 rounded transition-transform duration-300 ease-in-out z-40 ${
                    activeTab ? "translate-x-0" : "translate-x-full"
                }`}
            >
                <div className="p-2">
                    <div className="flex justify-end">
                        <button className="btn btn-sm btn-ghost" onClick={() => setActiveTab(null)}>
                            Close
                        </button>
                    </div>
                    {activeTab &&
                        tabs.map(
                            (tab) => tab.id === activeTab && <div key={tab.id}>{tab.content}</div>
                        )}
                </div>
            </div>
        </div>
    );
};

export default TabsSidebar;
