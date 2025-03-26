const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    getSatellitePositions: () => ipcRenderer.invoke("getSatellitePositions"),
    getSingleSatellitePosition: (satelliteName) =>
        ipcRenderer.invoke("getSingleSatellitePosition", satelliteName),
    getSatellitePositionForObserver: (satelliteName, observerName) =>
        ipcRenderer.invoke("getSatellitePositionForObserver", satelliteName, observerName),
    getSatellitePassesForObserver: (satelliteName, observerName) =>
        ipcRenderer.invoke("getSatellitePassesForObserver", satelliteName, observerName),
    getEpochTLEDate: (satelliteName) => ipcRenderer.invoke("getEpochTLEDate", satelliteName),

    getSerialPorts: () => ipcRenderer.invoke("getSerialPorts"),
    openSerialPort: (portName) => ipcRenderer.invoke("openSerialPort", portName),
    disconnectSerialPort: () => ipcRenderer.invoke("disconnectSerialPort"),
    sendCommand: (command) => ipcRenderer.invoke("sendCommand", command),

    getRotorPosition: () => ipcRenderer.invoke("getRotorPosition"),

    onSerialData: (callback) => {
        ipcRenderer.removeAllListeners("serial-data");
        ipcRenderer.on("serial-data", (event, data) => callback(data));
    },
    removeSerialDataListener: () => {
        ipcRenderer.removeAllListeners("serial-data");
    },

    getObservers: () => ipcRenderer.invoke("getObservers"), // Sudah ada
    addObserver: (observer) => ipcRenderer.invoke("addObserver", observer),
    updateObserver: (name, updatedObserver) =>
        ipcRenderer.invoke("updateObserver", name, updatedObserver),
    deleteObserver: (name) => ipcRenderer.invoke("deleteObserver", name),

    saveTLEFile: (filename, content) => ipcRenderer.invoke("save-tle-file", filename, content),

    // New TLE Source APIs
    getTLESources: () => ipcRenderer.invoke("getTLESources"),
    saveTLESource: (sourceName, url) => ipcRenderer.invoke("saveTLESource", sourceName, url),
    readTLEFromSource: (sourceName) => ipcRenderer.invoke("readTLEFromSource", sourceName),
    deleteTLESource: (sourceName) => ipcRenderer.invoke("deleteTLESource", sourceName),
    editTLESource: (sourceName, newURL) => ipcRenderer.invoke("editTLESource", sourceName, newURL),
    initializeTLESources: () => ipcRenderer.invoke("initializeTLESources"),
    refreshSatelliteCache: () => ipcRenderer.invoke("refreshSatelliteCache"),
});
