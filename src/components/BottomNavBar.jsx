import React, { useState } from "react";

const BottomNav = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleNav = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <div>
      {/* Parent Fixed Container */}
      <div className="fixed bottom-0 left-0 w-full flex flex-col items-center z-50">
        {/* Navbar */}
        <div className="w-full bg-gray-800 flex justify-center items-center p-4">
          <button
            onClick={toggleNav}
            className={`text-white py-2 px-4 rounded transition-all duration-300 ${isOpen ? "bg-blue-600" : "bg-gray-600"} hover:bg-blue-500 cursor-pointer focus:outline-none`}
          >
            {isOpen ? "Close Menu" : "Open Menu"}
          </button>
        </div>

        {/* Expanded Content */}
        <div
          className={`w-full bg-gray-700 text-white text-center flex items-center justify-center transition-all duration-500 ease-in-out overflow-hidden ${
            isOpen ? "h-[calc(30vh-4rem)] opacity-100" : "h-0 opacity-0"
          }`}
        >
          Expanded content stretches till bottom!
        </div>
      </div>
    </div>
  );
};

export default BottomNav;
