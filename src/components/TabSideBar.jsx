import React, { useState } from "react";
import SatellitePasses from "./SatellitePasses";

const TabsSidebar = ({ passes, selectedSatellite, activeTab, setActiveTab }) => {
  const tabs = [
    { id: "tab1", label: "Sat. and Obs.", content: <SatellitePasses passes={passes} selectedSatellite={selectedSatellite} /> },
    { id: "tab2", label: "Satellite Pass", content: <SatellitePasses passes={passes} selectedSatellite={selectedSatellite} /> },
    // { id: "tab3", label: "Tab 3", content: "Ini konten untuk Tab 3." },
  ];

  const toggleTab = (id) => {
    // Jika tab yang sama diklik, tutup sidebar, jika tidak, buka tab tersebut
    setActiveTab((prev) => (prev === id ? null : id));
  };

  return (
    <div>
      <div
        className={`fixed top-1/2 right-0 h-[90vh] transform -translate-y-1/2 transition-all duration-300 ease-in-out flex flex-col gap-y-20 z-50 ${
          activeTab ? "right-86" : "right-0"
        }`}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => toggleTab(tab.id)}
            className={`btn btn-sm border-black-300 z-50 rotate-270 origin-bottom-right transition-all duration-300 ease-in-out 
            ${activeTab === tab.id ? "btn-neutral" : "bg-blue-500"} text-white py-2 px-4`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Sidebar untuk konten tab */}
      <div
        className={`fixed top-0 right-0 h-[90vh] w-86 bg-base-100 border border-gray-300 rounded transition-transform duration-300 ease-in-out z-40 ${
          activeTab ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-2">
          {/* move to the right */}

          <div className="flex justify-end">
            <button className="btn btn-sm btn-ghost" onClick={() => setActiveTab(null)}>
              Close
            </button>
          </div>
          {activeTab && tabs.map((tab) => tab.id === activeTab && <div key={tab.id}>{tab.content}</div>)}
        </div>
      </div>
    </div>
  );
};

export default TabsSidebar;
