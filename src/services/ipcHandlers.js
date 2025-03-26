import { ipcMain } from "electron";
import * as satellite from "satellite.js";
import {
    getSingleSatellitePosition,
    getAllSatellitesPosition,
    getSatellitePositionForObserver,
    getSatellitePassesForObserver,
    getFormattedEpochTLEDate,
} from "./satelliteService.js";
import {
    getSerialPorts,
    openSerialPort,
    disconnectSerialPort,
    sendCommand,
} from "./serialService.js";
import {
    getAllObservers,
    getObserverByName,
    addObserver,
    updateObserver,
    deleteObserver,
} from "./observerService.js";
import {
    getTLESources,
    saveTLESource,
    readTLEFromSource,
    editTLESource,
    deleteTLESource,
    initializeTLESources,
} from "./tleService.js";

// Cache untuk menyimpan daftar satelit
let satelliteCache = null;

// Fungsi untuk memperbarui cache dari sumber TLE
const refreshSatelliteCache = async (sourceName = "CELESTRAK") => {
    satelliteCache = await readTLEFromSource(sourceName);
    console.log(`Satellite cache refreshed from ${sourceName}:`, satelliteCache);
};

// Fungsi bantu untuk mendapatkan satelit berdasarkan nama dari cache
const getSatelliteByName = async (satelliteName, sourceName = "CELESTRAK") => {
    if (!satelliteCache) await refreshSatelliteCache(sourceName);
    return satelliteCache.find((sat) => sat.name === satelliteName);
};

export const registerIpcHandlers = () => {
    // Inisialisasi sumber TLE dan cache
    ipcMain.handle("initializeTLESources", async () => {
        try {
            await initializeTLESources();
            await refreshSatelliteCache(); // Inisialisasi cache setelah sumber TLE siap
            return { success: true };
        } catch (err) {
            console.error("Failed to initialize TLE sources:", err);
            return { success: false, error: err.message };
        }
    });

    ipcMain.handle("getSingleSatellitePosition", async (event, satelliteName) => {
        const sat = await getSatelliteByName(satelliteName);
        if (!sat) return { error: "Satellite not found" };

        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        return getSingleSatellitePosition(satrec);
    });

    ipcMain.handle("getSatellitePositions", async () => {
        if (!satelliteCache) await refreshSatelliteCache();
        return getAllSatellitesPosition(satelliteCache);
    });

    ipcMain.handle(
        "getSatellitePositionForObserver",
        async (event, satelliteName, observerName) => {
            const sat = await getSatelliteByName(satelliteName);
            const observer = await getObserverByName(observerName);
            if (!sat || !observer) return { error: "Satellite or Observer not found" };

            const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
            return getSatellitePositionForObserver(satrec, observer);
        }
    );

    ipcMain.handle("getSatellitePassesForObserver", async (event, satelliteName, observerName) => {
        const sat = await getSatelliteByName(satelliteName);
        const observer = await getObserverByName(observerName);
        if (!sat || !observer) {
            return { error: "Satellite or Observer not found" };
        }

        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        const now = new Date();
        const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const timeStep = 1000;

        return getSatellitePassesForObserver(now, endTime, timeStep, satrec, observer);
    });

    ipcMain.handle("getEpochTLEDate", async (event, satelliteName) => {
        const sat = await getSatelliteByName(satelliteName);
        if (!sat) return { error: "Satellite not found" };

        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        const epochTLEDate = getFormattedEpochTLEDate(satrec);
        console.log(epochTLEDate);
        return epochTLEDate;
    });

    ipcMain.handle("getObservers", async () => {
        return await getAllObservers();
    });

    ipcMain.handle("addObserver", async (event, observer) => {
        try {
            await addObserver(observer);
            return { success: true };
        } catch (err) {
            console.error("Error adding observer:", err);
            return { error: "Failed to add observer" };
        }
    });

    ipcMain.handle("updateObserver", async (event, name, updatedObserver) => {
        try {
            await updateObserver(name, updatedObserver);
            return { success: true };
        } catch (err) {
            console.error("Error updating observer:", err);
            return { error: "Failed to update observer" };
        }
    });

    ipcMain.handle("deleteObserver", async (event, name) => {
        if (!name) {
            return { error: "Invalid observer name" };
        }
        try {
            await deleteObserver(name);
            return { success: true };
        } catch (err) {
            console.error("Error deleting observer:", err);
            return { error: "Failed to delete observer" };
        }
    });

    ipcMain.handle("getSerialPorts", async () => {
        return await getSerialPorts();
    });

    ipcMain.handle("openSerialPort", async (event, portName) => {
        return await openSerialPort(portName);
    });

    ipcMain.handle("disconnectSerialPort", async () => {
        return await disconnectSerialPort();
    });

    ipcMain.handle("sendCommand", async (event, command) => {
        return await sendCommand(command);
    });

    ipcMain.handle("getRotorPosition", async () => {
        return await sendCommand("C2");
    });

    ipcMain.handle("getTLESources", async () => {
        return await getTLESources();
    });

    ipcMain.handle("saveTLESource", async (event, sourceName, url) => {
        const result = await saveTLESource(sourceName, url);
        if (result.success) {
            await refreshSatelliteCache(sourceName); // Perbarui cache dengan sumber baru
            console.log(`Cache updated after adding ${sourceName}`);
        }
        return result;
    });

    ipcMain.handle("readTLEFromSource", async (event, sourceName) => {
        return await readTLEFromSource(sourceName);
    });

    ipcMain.handle("editTLESource", async (event, sourceName, newURL) => {
        const result = await editTLESource(sourceName, newURL);
        if (result.success) {
            await refreshSatelliteCache(sourceName); // Perbarui cache setelah edit
        }
        return result;
    });

    ipcMain.handle("deleteTLESource", async (event, sourceName) => {
        const result = await deleteTLESource(sourceName);
        if (result.success && satelliteCache) {
            satelliteCache = null; // Reset cache jika sumber dihapus
        }
        return result;
    });
};
