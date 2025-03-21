const { app, BrowserWindow, ipcMain } = require("electron");
const { SerialPort } = require("serialport");
const path = require("path");

let activePort = null;
let win;

function createWindow() {
    win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, "preload.js"),
        },
    });

    // Load the correct URL based on environment
    if (process.env.NODE_ENV === "development") {
        win.loadURL("http://localhost:5173"); // Vite dev server
        win.webContents.openDevTools(); // Optional: Open dev tools in dev mode
    } else {
        // Load the index.html from the dist folder within the asar archive
        win.loadFile(path.join(__dirname, "dist", "index.html")).catch((err) => {
            console.error("Failed to load index.html:", err);
        });
    }

    // IPC handlers for serial port (unchanged)
    ipcMain.handle("list-ports", async () => {
        try {
            const ports = await SerialPort.list();
            return ports;
        } catch (err) {
            console.error("Error reading ports:", err);
            return [];
        }
    });

    ipcMain.handle("connect-port", async (event, portPath) => {
        if (activePort) {
            return { success: false, message: "Already connected to a port" };
        }
        try {
            activePort = new SerialPort({ path: portPath, baudRate: 9600 });
            activePort.on("open", () => console.log(`Connected to ${portPath}`));
            activePort.on("error", (err) => console.error("Port error:", err));
            return { success: true, message: "Connected" };
        } catch (err) {
            console.error("Connection failed:", err);
            return { success: false, message: "Connection failed" };
        }
    });

    ipcMain.handle("disconnect-port", async () => {
        if (!activePort) {
            return { success: false, message: "Not connected" };
        }
        try {
            activePort.close();
            activePort = null;
            return { success: true, message: "Disconnected" };
        } catch (err) {
            console.error("Disconnect failed:", err);
            return { success: false, message: "Disconnect failed" };
        }
    });
}

app.whenReady().then(() => {
    createWindow();
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});
