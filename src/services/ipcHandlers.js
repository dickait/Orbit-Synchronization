import { ipcMain } from "electron";
import * as satellite from "satellite.js";
import si from "systeminformation";
import axios from "axios";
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
import { ActivationService } from "./activationService.js";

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
                const observer = await getObserverByName(observerName);
                if (!observer) throw new Error("Observer not found");

                const satelliteData = await readTLEFromSource(sourceName);
                const selectedSat = satelliteData.find((sat) => sat.name === satelliteName);
                if (!selectedSat) throw new Error("Satellite not found");

                const satrec = satellite.twoline2satrec(selectedSat.tle1, selectedSat.tle2);

                const now = new Date();
                const defaultStartTime = startTime ? new Date(startTime) : now;
                const timeStep = 240 * 1000;

                if (isNaN(defaultStartTime.getTime())) {
                    throw new Error("Invalid start time");
                }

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
                const observer = await getObserverByName(observerName);
                if (!observer) throw new Error("Observer not found");

                const satelliteData = await readTLEFromSource(sourceName);
                const selectedSat = satelliteData.find((sat) => sat.name === satelliteName);
                if (!selectedSat) throw new Error("Satellite not found");

                const satrec = satellite.twoline2satrec(selectedSat.tle1, selectedSat.tle2);

                const now = new Date();
                const defaultStartTime = startTime ? new Date(startTime) : now;
                const defaultEndTime = endTime
                    ? new Date(endTime)
                    : new Date(now.getTime() + 24 * 60 * 60 * 1000);
                const timeStep = 1 * 1000;

                if (
                    isNaN(defaultStartTime.getTime()) ||
                    isNaN(defaultEndTime.getTime()) ||
                    defaultStartTime >= defaultEndTime
                ) {
                    throw new Error("Invalid start or end time");
                }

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

    ipcMain.handle("openSerialPort", async (event, portName, baudRate) => {
        return await openSerialPort(portName, baudRate); // Terima baudRate sebagai parameter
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

    // ========================================
    // LICENSE ACTIVATION HANDLERS
    // ========================================

    // Initialize activation service
    const activationService = new ActivationService();

    // Get device fingerprint
    ipcMain.handle("getDeviceFingerprint", async () => {
        try {
            return await activationService.getDeviceFingerprint();
        } catch (error) {
            console.error("Failed to get device fingerprint:", error);
            return null;
        }
    });

    // Check if license is activated
    ipcMain.handle("isLicenseActivated", async () => {
        try {
            return await activationService.isLicenseActivated();
        } catch (error) {
            console.error("Failed to check license activation:", error);
            return false;
        }
    });

    // Activate license
    ipcMain.handle("activateLicense", async (event, licenseKey) => {
        try {
            return await activationService.activateLicense(licenseKey);
        } catch (error) {
            console.error("License activation failed:", error);
            return {
                success: false,
                error: error.message || "Activation failed",
            };
        }
    });

    // Verify license
    ipcMain.handle("verifyLicense", async () => {
        try {
            return await activationService.verifyLicense();
        } catch (error) {
            console.error("License verification failed:", error);
            return {
                valid: false,
                error: error.message || "Verification failed",
                code: "VERIFICATION_ERROR",
            };
        }
    });

    // Get license info
    ipcMain.handle("getLicenseInfo", async () => {
        try {
            return activationService.getLicenseInfo();
        } catch (error) {
            console.error("Failed to get license info:", error);
            return null;
        }
    });

    // Deactivate license
    ipcMain.handle("deactivateLicense", async () => {
        try {
            return await activationService.deactivateLicense();
        } catch (error) {
            console.error("License deactivation failed:", error);
            return {
                success: false,
                error: error.message || "Deactivation failed",
            };
        }
    });

    // Check license status before activation
    ipcMain.handle("checkLicenseStatus", async (event, licenseKey) => {
        try {
            return await activationService.checkLicenseStatus(licenseKey);
        } catch (error) {
            console.error("License status check failed:", error);
            return {
                valid: false,
                status: "error",
                error: error.message || "Status check failed",
                code: "CHECK_ERROR",
            };
        }
    });

    // Smart activate license with status validation
    ipcMain.handle("smartActivateLicense", async (event, licenseKey) => {
        try {
            return await activationService.smartActivateLicense(licenseKey);
        } catch (error) {
            console.error("Smart license activation failed:", error);
            return {
                success: false,
                error: error.message || "Activation failed",
                code: "ACTIVATION_ERROR",
            };
        }
    });

    // ========================================
    // HARDWARE INFO HANDLER
    // ========================================
    ipcMain.handle("get-hardware-info", async () => {
        try {
            // Fungsi untuk mendapatkan public IP
            const getPublicIp = async () => {
                try {
                    const response = await axios.get("https://api.ipify.org?format=json", {
                        timeout: 5000 // 5 second timeout
                    });
                    return response.data.ip;
                } catch (error) {
                    console.warn("Failed to get public IP:", error.message);
                    return "N/A";
                }
            };

            console.log("🔍 Gathering hardware information...");

            // Panggil semua promise secara bersamaan untuk efisiensi
            const [
                publicIp,
                boardData,
                cpuData,
                diskData,
                netData, // Objek ini sudah berisi IP lokal dan MAC address
            ] = await Promise.all([
                getPublicIp(),
                si.baseboard(),
                si.cpu(),
                si.diskLayout(),
                si.networkInterfaces("default"),
            ]);

            const hardwareInfo = {
                publicIp: publicIp,
                localIp: netData.ip4 || "N/A", // IP lokal
                motherboardSerial: boardData.serial || "N/A",
                cpuSignature: cpuData.signature || "N/A",
                diskSerial: diskData.length > 0 ? (diskData[0].serialNum || "N/A") : "N/A",
                macAddress: netData.mac || "N/A",
            };

            console.log("✅ Hardware information gathered successfully");
            return hardwareInfo;
        } catch (error) {
            console.error("❌ Failed to gather hardware info:", error);
            return { 
                error: error.message,
                publicIp: "N/A",
                localIp: "N/A",
                motherboardSerial: "N/A",
                cpuSignature: "N/A",
                diskSerial: "N/A",
                macAddress: "N/A"
            };
        }
    });
};
