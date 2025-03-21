import { ipcMain } from "electron";
import { satelliteList } from "../constants/satelliteData.js";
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
import * as satellite from "satellite.js";
import {
    getAllObservers,
    getObserverByName,
    addObserver,
    updateObserver,
    deleteObserver,
} from "./observerService.js";
import { getTLESources, saveTLESource, readTLEFromSource } from "./tleService.js";
import path from "path";

// Dynamically resolve ROOT directory
const rootDir =
    process.env.NODE_ENV === "development"
        ? path.resolve(__dirname, "..") // In dev: one level up
        : path.dirname(process.execPath); // In prod build: same folder as .exe

export const registerIpcHandlers = () => {
    ipcMain.handle("getSingleSatellitePosition", async (event, satelliteName) => {
        const sat = satelliteList.find((s) => s.name === satelliteName);
        if (!sat) return { error: "Satellite not found" };

        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        return getSingleSatellitePosition(satrec);
    });

    ipcMain.handle("getSatellitePositions", async () => {
        return getAllSatellitesPosition(satelliteList);
    });

    ipcMain.handle(
        "getSatellitePositionForObserver",
        async (event, satelliteName, observerName) => {
            const sat = satelliteList.find((s) => s.name === satelliteName);
            const observer = await getObserverByName(observerName);
            if (!sat || !observer) return { error: "Satellite or Observer not found" };

            const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
            return getSatellitePositionForObserver(satrec, observer);
        }
    );

    ipcMain.handle("getSatellitePassesForObserver", async (event, satelliteName, observerName) => {
        const sat = satelliteList.find((s) => s.name === satelliteName);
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
        const sat = satelliteList.find((s) => s.name === satelliteName);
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

    // Inside registerIpcHandlers function (add these handlers)
    ipcMain.handle("getTLESources", async () => {
        return await getTLESources();
    });

    ipcMain.handle("saveTLESource", async (event, sourceName, url) => {
        try {
            const result = await saveTLESource(sourceName, url);
            return result;
        } catch (err) {
            return { error: err.message };
        }
    });

    ipcMain.handle("readTLEFromSource", async (event, sourceName) => {
        try {
            const satelliteList = await readTLEFromSource(sourceName);
            return satelliteList;
        } catch (err) {
            return { error: err.message };
        }
    });
};
