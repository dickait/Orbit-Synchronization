const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    // TLE Sources
    initializeTLESources: () => ipcRenderer.invoke("initializeTLESources"),
    getTLESources: () => ipcRenderer.invoke("getTLESources"),
    saveTLESource: (sourceName, url) => ipcRenderer.invoke("saveTLESource", sourceName, url),
    readTLEFromSource: (sourceName) => ipcRenderer.invoke("readTLEFromSource", sourceName),
    editTLESource: (sourceName, newURL) => ipcRenderer.invoke("editTLESource", sourceName, newURL),
    deleteTLESource: (sourceName) => ipcRenderer.invoke("deleteTLESource", sourceName),
    updateTLEFromSource: (name) => ipcRenderer.invoke("updateTLEFromSource", sourceName),

    // Satellite Position and Passes
    getSingleSatellitePosition: (satelliteName, sourceName) =>
        ipcRenderer.invoke("getSingleSatellitePosition", satelliteName, sourceName),
    getSatellitePositionForObserver: (satelliteName, observerName, sourceName) =>
        ipcRenderer.invoke(
            "getSatellitePositionForObserver",
            satelliteName,
            observerName,
            sourceName || "CELESTRAK"
        ),
    getSatelliteOrbitPositionsForObserver: (satelliteName, observerName, sourceName, startTime) =>
        ipcRenderer.invoke(
            "getSatelliteOrbitPositionsForObserver",
            satelliteName,
            observerName,
            sourceName,
            startTime
        ),
    getSatellitePassesForObserver: (satelliteName, observerName, sourceName, startTime, endTime) =>
        ipcRenderer.invoke(
            "getSatellitePassesForObserver",
            satelliteName,
            observerName,
            sourceName || "CELESTRAK",
            startTime, // Tambahkan startTime
            endTime // Tambahkan endTime
        ),
    getEpochTLEDate: (satelliteName, sourceName) =>
        ipcRenderer.invoke("getEpochTLEDate", satelliteName, sourceName || "CELESTRAK"),
    // Observers
    getObservers: () => ipcRenderer.invoke("getObservers"),
    addObserver: (observer) => ipcRenderer.invoke("addObserver", observer),
    updateObserver: (name, updatedObserver) =>
        ipcRenderer.invoke("updateObserver", name, updatedObserver),
    deleteObserver: (name) => ipcRenderer.invoke("deleteObserver", name),

    // Serial Port
    getSerialPorts: () => ipcRenderer.invoke("getSerialPorts"),
    openSerialPort: (portName) => ipcRenderer.invoke("openSerialPort", portName),
    disconnectSerialPort: () => ipcRenderer.invoke("disconnectSerialPort"),
    sendCommand: (command) => ipcRenderer.invoke("sendCommand", command),
    onSerialData: (callback) => ipcRenderer.on("serial-data", (event, data) => callback(data)),
    removeSerialDataListener: () => ipcRenderer.removeAllListeners("serial-data"),

    // License Management
    getDeviceFingerprint: () => ipcRenderer.invoke("getDeviceFingerprint"),
    isLicenseActivated: () => ipcRenderer.invoke("isLicenseActivated"),
    activateLicense: (licenseKey) => ipcRenderer.invoke("activateLicense", licenseKey),
    checkLicenseStatus: (licenseKey) => ipcRenderer.invoke("checkLicenseStatus", licenseKey),
    smartActivateLicense: (licenseKey) => ipcRenderer.invoke("smartActivateLicense", licenseKey),
    verifyLicense: () => ipcRenderer.invoke("verifyLicense"),
    getLicenseInfo: () => ipcRenderer.invoke("getLicenseInfo"),
    deactivateLicense: () => ipcRenderer.invoke("deactivateLicense"),

    // Hardware Information
    getHardwareInfo: () => ipcRenderer.invoke("get-hardware-info"),
});
