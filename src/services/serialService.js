import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";
import { BrowserWindow } from "electron";

let port;
let parser;

function forwardSerialData(data) {
  const win = BrowserWindow.getAllWindows()[0];
  if (win) {
    win.webContents.send("serial-data", data);
  }
}

export async function getSerialPorts() {
  try {
    const ports = await SerialPort.list();
    return ports.map((p) => ({ path: p.path, manufacturer: p.manufacturer || "Unknown", serialNumber: p.serialNumber || "N/A" }));
  } catch (error) {
    console.error("Failed to get serial ports:", error);
    return [];
  }
}

export function openSerialPort(portName, baudRate) {
  return new Promise((resolve, reject) => {
    if (port && port.isOpen) {
      reject("Port already open.");
      return;
    }

    port = new SerialPort({
      path: portName,
      baudRate: baudRate || 9600, // Gunakan baudRate dari parameter, default ke 9600 jika tidak ada
      autoOpen: false,
    });

    parser = port.pipe(new ReadlineParser({ delimiter: "\r\n" }));

    let dataBuffer = "";

    parser.on("data", (data) => {
      dataBuffer += data;
      const signMatches = dataBuffer.match(/[+-]/g) || [];
      if (signMatches.length >= 2) {
        const matchTwo = dataBuffer.match(/([-+]\d+)([-+]\d+)/);
        if (matchTwo) {
          const azimuth = parseInt(matchTwo[1], 10);
          const elevation = parseInt(matchTwo[2], 10);
          console.log(`Parsed azimuth: ${azimuth}, elevation: ${elevation}`);
          forwardSerialData({ azimuth, elevation });
          dataBuffer = "";
        }
      } else if (signMatches.length === 1) {
        const matchOne = dataBuffer.match(/([-+]\d+)/);
        if (matchOne) {
          const azimuth = parseInt(matchOne[1], 10);
          forwardSerialData({ azimuth });
          dataBuffer = "";
        }
      }
    });

    port.open((err) => {
      if (err) {
        reject("Error opening port: " + err.message);
      } else {
        console.log("Serial port opened:", portName, "with baud rate:", baudRate);
        resolve("Connected to " + portName);
      }
    });
  });
}

export function disconnectSerialPort() {
  return new Promise((resolve, reject) => {
    if (!port || !port.isOpen) {
      reject("No port is open.");
      return;
    }

    port.close((err) => {
      if (err) {
        reject("Error closing port: " + err.message);
      } else {
        console.log("Serial port closed.");
        resolve("Disconnected");
      }
    });
  });
}

export function sendCommand(command) {
  return new Promise((resolve, reject) => {
    if (!port || !port.isOpen) {
      reject("No open serial port.");
      return;
    }

    port.write(command + "\n", (err) => {
      if (err) {
        reject("Failed to send command: " + err.message);
      } else {
        console.log("Command sent:", command);
        resolve("Command sent: " + command);
      }
    });
  });
}
