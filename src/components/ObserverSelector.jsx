import React, { useState, useEffect } from "react";

const ObserverSelector = ({ selectedObserver, setSelectedObserver }) => {
  const [observers, setObservers] = useState([]);

  // Ambil data observer dari Electron API saat komponen dimuat
  useEffect(() => {
    loadObservers();
  }, []);

  const loadObservers = async () => {
    try {
      const observerList = await window.electronAPI.getObservers();
      setObservers(observerList);
    } catch (err) {
      console.error("Error loading observers:", err);
      setObservers([]); // Default ke array kosong jika gagal
    }
  };

  return (
    <select value={selectedObserver} onChange={(e) => setSelectedObserver(e.target.value)}>
      <option value="">Pilih Observer</option>
      {observers.map((obs) => (
        <option key={obs.name} value={obs.name}>
          {obs.name}
        </option>
      ))}
    </select>
  );
};

export default ObserverSelector;
