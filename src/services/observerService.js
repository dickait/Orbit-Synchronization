import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Required for ES Modules (since you're using `import` style)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dynamically resolve ROOT directory:
const rootDir =
    process.env.NODE_ENV === "development"
        ? path.resolve(__dirname, "..") // In dev: one level up
        : path.dirname(process.execPath); // In prod build: same folder as .exe

const observerFilePath = path.join(rootDir, "observers.json");

// Default data
const initialObserverList = [
    { name: "Jakarta", latitude: -6.2, longitude: 106.816666, altitude: 10 },
    { name: "Bandung", latitude: -6.917464, longitude: 107.619122, altitude: 768 },
    { name: "Surabaya", latitude: -7.257472, longitude: 112.752088, altitude: 4 },
    { name: "Jayapura", latitude: -2.533333, longitude: 140.7, altitude: 289 },
    { name: "Makassar", latitude: -5.147665, longitude: 119.432731, altitude: 5 },
    { name: "Denpasar", latitude: -8.65, longitude: 115.216667, altitude: 4 },
    { name: "Medan", latitude: 3.583333, longitude: 98.666667, altitude: 23 },
    { name: "Padang", latitude: -0.94924, longitude: 100.35427, altitude: 0 },
    { name: "Pontianak", latitude: -0.033333, longitude: 109.333333, altitude: 0 },
    { name: "Ambon", latitude: -3.69583, longitude: 128.18361, altitude: 0 },
    { name: "Aceh", latitude: 5.55, longitude: 95.316667, altitude: 0 },
    { name: "Brazil", latitude: -15.783333, longitude: -47.866667, altitude: 1 },
    { name: "Spanyol", latitude: 40.416775, longitude: -3.70379, altitude: 1 },
    { name: "Kenya", latitude: -1.286389, longitude: 36.817223, altitude: 1 },
    { name: "Nigeria", latitude: 9.05785, longitude: 7.49508, altitude: 1 },
    { name: "Maldives", latitude: 4.175496, longitude: 73.509347, altitude: 1 },
    { name: "Custom", latitude: 1.6323991, longitude: -20.412882, altitude: 1 },
    { name: "Custom2", latitude: 1.6323991, longitude: -55.412882, altitude: 1 },
    { name: "Rancabungur", latitude: -6.535654, longitude: 106.7011967, altitude: 170 },
];

// Initialize observer file if not present
export const initializeObservers = async () => {
    try {
        // Check file existence
        const exists = await fs
            .access(observerFilePath)
            .then(() => true)
            .catch(() => false);

        if (!exists) {
            await fs.writeFile(observerFilePath, JSON.stringify(initialObserverList, null, 2));
        }
    } catch (err) {
        console.error("Error initializing observers:", err);
    }
};

// Read all observers
export const getAllObservers = async () => {
    try {
        const rawData = await fs.readFile(observerFilePath, "utf8");
        return JSON.parse(rawData);
    } catch (err) {
        console.error("Error reading observers:", err);
        return [];
    }
};

// Add observer
export const addObserver = async (newObserver) => {
    const observers = await getAllObservers();
    observers.push(newObserver);
    await fs.writeFile(observerFilePath, JSON.stringify(observers, null, 2));
    return observers;
};

// Update observer
export const updateObserver = async (name, updatedObserver) => {
    const observers = await getAllObservers();
    const index = observers.findIndex((obs) => obs.name === name);
    if (index !== -1) {
        observers[index] = { ...observers[index], ...updatedObserver };
        await fs.writeFile(observerFilePath, JSON.stringify(observers, null, 2));
        return observers;
    }
    throw new Error("Observer not found");
};

// Delete observer
export const deleteObserver = async (name) => {
    const observers = await getAllObservers();
    const filteredObservers = observers.filter((obs) => obs.name !== name);
    await fs.writeFile(observerFilePath, JSON.stringify(filteredObservers, null, 2));
    return filteredObservers;
};

// Find observer by name
export const getObserverByName = async (observerName) => {
    const observers = await getAllObservers();
    const observer = observers.find((obs) => obs.name === observerName);
    return observer || null;
};

// Initialize at load
initializeObservers();
