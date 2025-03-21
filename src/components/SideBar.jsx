import React from "react";

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <div
      className={`fixed top-10 right-0 h-[90vh] w-64 bg-base-100 border transform transition-transform duration-300 ease-in-out z-40 ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}
    >
      <div className="p-4">
        <h2 className="text-lg font-bold mb-4">Sidebar</h2>
        <button className="btn btn-sm btn-ghost" onClick={onClose}>
          Close
        </button>
        <div className="mt-4">
          <p>This is the sidebar content.</p>
          <p>You can add more components here.</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
