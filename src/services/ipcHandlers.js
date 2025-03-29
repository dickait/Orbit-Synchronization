import { ipcMain } from "electron";
import * as satellite from "satellite.js";
import {
    getSingleSatellitePosition,
    getAllSatellitesPosition,
    getSatellitePositionForObserver,
    getSatellitePassesForObserver,
    getFormattedEpochTLEDate,
    getSatelliteOrbitPositionsForObserver,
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
    updateTLEFromSource,
} from "./tleService.js";

// Cache untuk menyimpan daftar satelit
let satelliteCache = null;

export const registerIpcHandlers = () => {
    // Inisialisasi sumber TLE
    ipcMain.handle("initializeTLESources", async () => {
        try {
            await initializeTLESources();
            return { success: true };
        } catch (err) {
            console.error("Failed to initialize TLE sources:", err);
            return { success: false, error: err.message };
        }
    });

    ipcMain.handle(
        "getSingleSatellitePosition",
        async (event, satelliteName, sourceName = "CELESTRAK") => {
            const satellites = await readTLEFromSource(sourceName);
            const sat = satellites.find((sat) => sat.name === satelliteName);
            if (!sat) return { error: "Satellite not found" };

            const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
            return getSingleSatellitePosition(satrec);
        }
    );

    ipcMain.handle("getSatellitePositions", async (event, sourceName = "CELESTRAK") => {
        const satellites = await readTLEFromSource(sourceName);
        return getAllSatellitesPosition(satellites);
    });

    ipcMain.handle(
        "getSatellitePositionForObserver",
        async (event, satelliteName, observerName, sourceName = "CELESTRAK") => {
            const satellites = await readTLEFromSource(sourceName);
            const sat = satellites.find((sat) => sat.name === satelliteName);
            const observer = await getObserverByName(observerName);
            if (!sat || !observer) return { error: "Satellite or Observer not found" };

            const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
            return getSatellitePositionForObserver(satrec, observer);
        }
    );

    ipcMain.handle(
        "getSatelliteOrbitPositionsForObserver",
        async (event, satelliteName, observerName, sourceName = "CELESTRAK", startTime) => {
            try {
                // Ambil data observer
                const observer = await getObserverByName(observerName);
                if (!observer) throw new Error("Observer not found");

                // Ambil data TLE dari source
                const satelliteData = await readTLEFromSource(sourceName);
                const selectedSat = satelliteData.find((sat) => sat.name === satelliteName);
                if (!selectedSat) throw new Error("Satellite not found");

                // Konversi TLE ke satrec
                const satrec = satellite.twoline2satrec(selectedSat.tle1, selectedSat.tle2);

                // Tentukan waktu mulai
                const now = new Date();
                const defaultStartTime = startTime ? new Date(startTime) : now;
                const timeStep = 1000; // 10 detik

                if (isNaN(defaultStartTime.getTime())) {
                    throw new Error("Invalid start time");
                }

                // Hitung posisi orbit untuk satu periode orbit
                const orbitPositions = getSatelliteOrbitPositionsForObserver(
                    satrec,
                    observer,
                    defaultStartTime,
                    timeStep
                );

                return orbitPositions;
            } catch (error) {
                console.error("Error in getSatelliteOrbitPositionsForObserver:", error);
                return { error: error.message };
            }
        }
    );

    ipcMain.handle(
        "getSatellitePassesForObserver",
        async (
            event,
            satelliteName,
            observerName,
            sourceName = "CELESTRAK",
            startTime,
            endTime
        ) => {
            try {
                // Ambil data observer
                const observer = await getObserverByName(observerName);
                if (!observer) throw new Error("Observer not found");

                // Ambil data TLE dari source
                const satelliteData = await readTLEFromSource(sourceName); // Sesuaikan dengan implementasi Anda
                const selectedSat = satelliteData.find((sat) => sat.name === satelliteName);
                if (!selectedSat) throw new Error("Satellite not found");

                // Konversi TLE ke satrec
                const satrec = satellite.twoline2satrec(selectedSat.tle1, selectedSat.tle2);

                // Tentukan waktu mulai dan akhir
                const now = new Date();
                const defaultStartTime = startTime ? new Date(startTime) : now;
                const defaultEndTime = endTime
                    ? new Date(endTime)
                    : new Date(now.getTime() + 24 * 60 * 60 * 1000); // Default 1 hari ke depan
                const timeStep = 60 * 1000; // 1 menit

                if (
                    isNaN(defaultStartTime.getTime()) ||
                    isNaN(defaultEndTime.getTime()) ||
                    defaultStartTime >= defaultEndTime
                ) {
                    throw new Error("Invalid start or end time");
                }

                // Hitung passes menggunakan fungsi dari satelliteService
                const passes = getSatellitePassesForObserver(
                    defaultStartTime,
                    defaultEndTime,
                    timeStep,
                    satrec,
                    observer
                );

                return passes;
            } catch (error) {
                return { error: error.message };
            }
        }
    );

    ipcMain.handle("getEpochTLEDate", async (event, satelliteName, sourceName = "CELESTRAK") => {
        const satellites = await readTLEFromSource(sourceName);
        const sat = satellites.find((sat) => sat.name === satelliteName);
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
        return await saveTLESource(sourceName, url);
    });

    ipcMain.handle("readTLEFromSource", async (event, sourceName) => {
        return await readTLEFromSource(sourceName);
    });

    ipcMain.handle("editTLESource", async (event, sourceName, newURL) => {
        return await editTLESource(sourceName, newURL);
    });

    ipcMain.handle("deleteTLESource", async (event, sourceName) => {
        return await deleteTLESource(sourceName);
    });

    ipcMain.handle(
        "updateTLEFromSource",
        async (event, sourceName) => await updateTLEFromSource(sourceName)
    );
};
