import React from "react";
import SatellitePasses from "./SatellitePasses";
import SatObsAntSideBar from "./SatObsAntSideBar";

const TabsSidebar = ({
    passes,
    selectedSatellite,
    activeTab,
    setActiveTab,
    observers,
    selectedObserver,
    tleSources,
    satellites,
    loadSatellitesFromSource,
    epochTLEDate,
    fetchSatellitePassesForObserver,
    licenseInfo,
}) => {
    const tabs = [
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
                    licenseInfo={licenseInfo}
                />
            ),
        },
    ];

    const toggleTab = (id) => {
        // Check if unlicensed and trying to access Satellite Pass
        if (!licenseInfo && id === "tab2") {
            // Show popup notification
            const popup = document.createElement("div");
            popup.className =
                "fixed inset-0 flex items-center justify-center z-[100] pointer-events-none";
            popup.innerHTML = `
        <div class="bg-white border-2 border-gray-300 rounded-lg shadow-xl p-6 max-w-sm mx-4 text-center pointer-events-auto">
          <div class="text-4xl mb-4">🔒</div>
          <h3 class="text-lg font-bold mb-2">Feature Restricted</h3>
          <p class="text-gray-600 mb-4">Satellite Pass tracking is only available in the licensed version.</p>
          <button class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded mr-2" onclick="this.parentElement.parentElement.remove();">OK</button>
          <button class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded" onclick="
            this.parentElement.parentElement.remove();
            const aboutTab = document.querySelector('input[aria-label=\"About\"]');
            if (aboutTab) {
              aboutTab.click();
              const configButton = document.getElementById('config-toggle');
              if (configButton && !configButton.textContent.includes('⬇️')) {
                configButton.click();
              }
            }
          ">Buy License</button>
        </div>
      `;
            document.body.appendChild(popup);
            return;
        }

        setActiveTab((prev) => (prev === id ? null : id));
    };

    return (
        <div>
            <div
                className={`fixed top-1/2 right-0 h-[82vh] transform -translate-y-1/2 transition-all duration-300 ease-in-out flex flex-col gap-y-20 z-50 ${
                    activeTab ? "right-86" : "right-0"
                }`}
            >
                {tabs.map((tab) => {
                    const isRestricted = !licenseInfo && tab.id === "tab2";
                    return (
                        <button
                            key={tab.id}
                            onClick={() => toggleTab(tab.id)}
                            className={`btn btn-sm border-black-300 z-50 rotate-270 origin-bottom-right transition-all duration-300 ease-in-out 
              ${
                  isRestricted
                      ? "bg-gray-500 cursor-not-allowed opacity-75"
                      : activeTab === tab.id
                      ? "btn-warning"
                      : "bg-blue-500"
              } text-white py-2 px-4`}
                            title={isRestricted ? "Feature restricted - License required" : ""}
                        >
                            <span className="flex items-center gap-1">
                                {isRestricted && <span>🔒</span>}
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div
                className={`fixed top-20 right-0 h-[81vh] w-86 bg-base-100 border border-gray-300 rounded transition-transform duration-300 ease-in-out z-40 ${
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
