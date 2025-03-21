const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
    listPorts: () => ipcRenderer.invoke("list-ports"),
    connectPort: (portPath) => ipcRenderer.invoke("connect-port", portPath),
    disconnectPort: () => ipcRenderer.invoke("disconnect-port"),
});
