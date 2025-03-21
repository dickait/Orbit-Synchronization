// src/services/tleService.js
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Required for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dynamically resolve ROOT directory
const rootDir =
    process.env.NODE_ENV === "development"
        ? path.resolve(__dirname, "..")
        : path.dirname(process.execPath);

const tleDir = path.join(rootDir, "tle");

// Ensure tle directory exists
const initializeTLEDir = async () => {
    try {
        await fs.mkdir(tleDir, { recursive: true });
    } catch (err) {
        console.error("Error creating TLE directory:", err);
    }
};

// Fetch TLE from URL
export const fetchTLEFromURL = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch TLE data");
    return await response.text();
};

// Parse TLE text to satellite list
export const parseTLEToList = (rawText) => {
    const lines = rawText.split(/\r?\n/).filter((line) => line.trim() !== "");
    const satellites = [];

    for (let i = 0; i < lines.length; i += 3) {
        const name = lines[i].trim();
        const tle1 = lines[i + 1]?.trim();
        const tle2 = lines[i + 2]?.trim();

        if (name && tle1 && tle2) {
            satellites.push({ name, tle1, tle2 });
        }
    }
    return satellites;
};

// Save TLE source
export const saveTLESource = async (sourceName, url) => {
    await initializeTLEDir();
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fetchTLEFromURL(url);
        await fs.writeFile(filePath, tleText, "utf8");
        return { success: true, filePath };
    } catch (err) {
        console.error("Error saving TLE source:", err);
        throw new Error(`Failed to save TLE source: ${err.message}`);
    }
};

// Get all TLE sources from tle folder
export const getTLESources = async () => {
    await initializeTLEDir();
    try {
        const files = await fs.readdir(tleDir);
        return files
            .filter((file) => file.endsWith("-TLE.txt"))
            .map((file) => ({
                name: file.replace("-TLE.txt", ""),
                filePath: path.join(tleDir, file),
            }));
    } catch (err) {
        console.error("Error reading TLE sources:", err);
        return [];
    }
};

// Read and parse TLE file by source name
export const readTLEFromSource = async (sourceName) => {
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fs.readFile(filePath, "utf8");
        return parseTLEToList(tleText);
    } catch (err) {
        console.error(`Error reading TLE file ${sourceName}:`, err);
        throw new Error(`Failed to read TLE file: ${err.message}`);
    }
};

// Initialize default CELESTRAK source
export const initializeTLESources = async () => {
    await initializeTLEDir();
    const defaultSource = {
        name: "CELESTRAK",
        url: "https://celestrak.org/NORAD/elements/resource.txt",
    };
    const filePath = path.join(tleDir, `${defaultSource.name}-TLE.txt`);
    const exists = await fs
        .access(filePath)
        .then(() => true)
        .catch(() => false);
    console.log("CELESTRAK TLE exists:", exists);

    if (!exists) {
        await saveTLESource(defaultSource.name, defaultSource.url);
    }
};

// Call initialization
initializeTLESources();
