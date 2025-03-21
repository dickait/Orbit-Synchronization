import { SerialPort } from "serialport";
import { ReadlineParser } from "@serialport/parser-readline";
import { BrowserWindow } from "electron";

let port;
let parser;

function forwardSerialData(data) {
  // Dapatkan jendela utama (asumsi hanya ada satu jendela)
  const win = BrowserWindow.getAllWindows()[0];
  if (win) {
    win.webContents.send("serial-data", data);
  }
}

/**
 * Mendapatkan daftar serial port yang tersedia.
 */
export async function getSerialPorts() {
  try {
    const ports = await SerialPort.list();
    return ports.map((p) => ({ path: p.path, manufacturer: p.manufacturer || "Unknown", serialNumber: p.serialNumber || "N/A" }));
  } catch (error) {
    console.error("Failed to get serial ports:", error);
    return [];
  }
}

/**
 * Membuka koneksi ke port serial yang dipilih.
 * @param {string} portName - Nama port serial (misalnya "COM3" atau "/dev/ttyUSB0")
 */
export function openSerialPort(portName) {
  return new Promise((resolve, reject) => {
    if (port && port.isOpen) {
      reject("Port already open.");
      return;
    }

    port = new SerialPort({
      path: portName,
      baudRate: 9600,
      autoOpen: false,
    });

    parser = port.pipe(new ReadlineParser({ delimiter: "\r\n" }));

    // Buffer untuk mengakumulasi data yang diterima
    let dataBuffer = "";

    // Dengarkan data yang diterima dari parser
    parser.on("data", (data) => {
      // console.log(`Received data: ${data}`);
      // Akumulasi data ke buffer
      dataBuffer += data;
      // console.log(`Data buffer: ${dataBuffer}`);

      // Hitung jumlah tanda "+" atau "-" yang ada di buffer
      const signMatches = dataBuffer.match(/[+-]/g) || [];
      if (signMatches.length >= 2) {
        const matchTwo = dataBuffer.match(/([-+]\d+)([-+]\d+)/);
        if (matchTwo) {
          const azimuth = parseInt(matchTwo[1], 10);
          const elevation = parseInt(matchTwo[2], 10);
          console.log(`Parsed azimuth: ${azimuth}, elevation: ${elevation}`);

          // Kirim data ke renderer process dalam format JSON
          forwardSerialData({ azimuth, elevation });

          // Reset buffer setelah parsing berhasil
          dataBuffer = "";
        }
      } else if (signMatches.length === 1) {
        const matchOne = dataBuffer.match(/([-+]\d+)/);
        if (matchOne) {
          const azimuth = parseInt(matchOne[1], 10);
          // console.log(`Parsed azimuth only: ${azimuth}`);

          // Kirim data hanya untuk azimuth
          forwardSerialData({ azimuth });

          // Reset buffer setelah parsing berhasil
          dataBuffer = "";
        }
      }
    });

    port.open((err) => {
      if (err) {
        reject("Error opening port: " + err.message);
      } else {
        console.log("Serial port opened:", portName);
        resolve("Connected to " + portName);
      }
    });
  });
}

/**
 * Menutup koneksi ke port serial.
 */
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

/**
 * Mengirim perintah ke perangkat melalui serial.
 * @param {string} command - Perintah yang akan dikirim (misalnya "AZ90" atau "EL45").
 */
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
