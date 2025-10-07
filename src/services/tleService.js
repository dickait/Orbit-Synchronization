// src/services/tleService.js
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { sanitizeErrorForUser, logErrorForDebugging } from "../utils/errorSanitizer.js";

// Required for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dynamically resolve ROOT directory
const rootDir =
    process.env.NODE_ENV === "development"
        ? path.resolve(__dirname, "..")
        : path.dirname(process.execPath);

const tleDir = path.join(rootDir, "tle");
const tleJsonPath = path.join(tleDir, "tle.json");

// Ensure tle directory exists
const initializeTLEDir = async () => {
    try {
        await fs.mkdir(tleDir, { recursive: true });
    } catch (err) {
        logErrorForDebugging(err, 'initializeTLEDir');
        console.error("Error creating TLE directory - Please check permissions");
    }
};

// Fetch TLE from URL
export const fetchTLEFromURL = async (url) => {
    const response = await fetch(url);
    if (!response.ok) {
        const sanitizedError = sanitizeErrorForUser(new Error(`HTTP ${response.status}`), 'network_request');
        throw new Error(sanitizedError.error);
    }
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

// Load tle.json content
const loadTLESourcesJson = async () => {
    await initializeTLEDir();
    try {
        const data = await fs.readFile(tleJsonPath, "utf8");
        return JSON.parse(data);
    } catch (err) {
        if (err.code === "ENOENT") {
            // If file doesn't exist, return empty array
            return [];
        }
        console.error("Error loading tle.json:", err);
        throw err;
    }
};

// Save tle.json content
const saveTLESourcesJson = async (sources) => {
    await initializeTLEDir();
    try {
        await fs.writeFile(tleJsonPath, JSON.stringify(sources, null, 2), "utf8");
    } catch (err) {
        console.error("Error saving tle.json:", err);
        throw err;
    }
};

// Save TLE source (updates both TLE file and tle.json)
export const saveTLESource = async (sourceName, url) => {
    await initializeTLEDir();
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fetchTLEFromURL(url);
        await fs.writeFile(filePath, tleText, "utf8");

        // Update tle.json
        const sources = await loadTLESourcesJson();
        const existingIndex = sources.findIndex((s) => s.name === sourceName);
        if (existingIndex !== -1) {
            sources[existingIndex] = { name: sourceName, url };
        } else {
            sources.push({ name: sourceName, url });
        }
        await saveTLESourcesJson(sources);

        return { success: true, filePath };
    } catch (err) {
        console.error("Error saving TLE source:", err);
        throw new Error(`Failed to save TLE source: ${err.message}`);
    }
};

// Get all TLE sources from tle.json
export const getTLESources = async () => {
    try {
        const sources = await loadTLESourcesJson();
        return sources.map((source) => ({
            name: source.name,
            url: source.url, // Changed from filePath to url
        }));
    } catch (err) {
        console.error("Error reading TLE sources:", err);
        return [];
    }
};

// Read and parse TLE file by source name
export const readTLEFromSource = async (sourceName) => {
    console.log("Reading TLE from source:", sourceName);
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fs.readFile(filePath, "utf8");
        return parseTLEToList(tleText);
    } catch (err) {
        console.error(`Error reading TLE file ${sourceName}:`, err);
        throw new Error(`Failed to read TLE file: ${err.message}`);
    }
};

// Update TLE from existing source
export const updateTLEFromSource = async (sourceName) => {
    const sources = await loadTLESourcesJson();
    const source = sources.find((s) => s.name === sourceName);
    if (!source || !source.url) {
        throw new Error("Source not found or invalid URL");
    }

    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fetchTLEFromURL(source.url);
        await fs.writeFile(filePath, tleText, "utf8");
        return { success: true, filePath };
    } catch (err) {
        console.error(`Error updating TLE for ${sourceName}:`, err);
        throw new Error(`Failed to update TLE: ${err.message}`);
    }
};

// Edit TLE source
export const editTLESource = async (sourceName, newURL) => {
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        const tleText = await fetchTLEFromURL(newURL);
        await fs.writeFile(filePath, tleText, "utf8");

        // Update tle.json
        const sources = await loadTLESourcesJson();
        const existingIndex = sources.findIndex((s) => s.name === sourceName);
        if (existingIndex !== -1) {
            sources[existingIndex] = { name: sourceName, url: newURL };
            await saveTLESourcesJson(sources);
        }
        return { success: true, filePath };
    } catch (err) {
        console.error(`Error editing TLE source ${sourceName}:`, err);
        throw new Error(`Failed to edit TLE source: ${err.message}`);
    }
};

// Delete TLE source
export const deleteTLESource = async (sourceName) => {
    const filePath = path.join(tleDir, `${sourceName}-TLE.txt`);
    try {
        await fs.unlink(filePath);
        const sources = await loadTLESourcesJson();
        const updatedSources = sources.filter((s) => s.name !== sourceName);
        await saveTLESourcesJson(updatedSources);
        return { success: true };
    } catch (err) {
        console.error(`Error deleting TLE source ${sourceName}:`, err);
        throw new Error(`Failed to delete TLE source: ${err.message}`);
    }
};

// Initialize default CELESTRAK source
export const initializeTLESources = async () => {
    await initializeTLEDir();
    const defaultSource = {
        name: "CELESTRAK",
        url: "https://celestrak.org/NORAD/elements/resource.txt",
    };
    const sources = await loadTLESourcesJson();
    const sourceExists = sources.some((s) => s.name === defaultSource.name);

    if (!sourceExists) {
        await saveTLESource(defaultSource.name, defaultSource.url);
    }
};

// Call initialization
// initializeTLESources();
