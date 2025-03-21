import React from "react";

const SidebarWithButton = ({ isOpen, toggleSidebar }) => {
  return (
    <>
      {/* Sidebar */}
      <div
        className={`fixed top-1/2 right-0 transform -translate-y-1/2 h-[90vh] w-64 bg-base-100 border-l shadow-lg transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-4">
          <h2 className="text-lg font-bold mb-4">Sidebar</h2>
          <button className="btn btn-sm btn-ghost" onClick={toggleSidebar}>
            Close
          </button>
          <div className="mt-4">
            <p>This is the sidebar content.</p>
            <p>You can add more components here.</p>
          </div>
        </div>
      </div>

      {/* Floating Button yang menempel pada sidebar */}
      <button
        className={`fixed top-1/2 transform -translate-y-1/2 z-50 btn btn-primary shadow-lg rounded-l-full px-3 py-2 text-sm transition-all duration-300 ease-in-out ${
          isOpen ? "right-64" : "right-0"
        }`}
        onClick={toggleSidebar}
      >
        {isOpen ? "⬅️" : "➡️"}
      </button>
    </>
  );
};

export default SidebarWithButton;
