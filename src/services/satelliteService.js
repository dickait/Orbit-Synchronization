import * as satellite from "satellite.js";

/**
 * Mengonversi epoch dari satrec TLE ke format readable: "YYYY-MM-DD HH:mm:ss UTC".
 * @param {Object} satrec - Objek satelit TLE yang telah dikonversi ke format satrec.
 * @returns {String} - Epoch TLE dalam format "YYYY-MM-DD HH:mm:ss UTC".
 */
export function getFormattedEpochTLEDate(satrec) {
    const year = satrec.epochyr < 57 ? 2000 + satrec.epochyr : 1900 + satrec.epochyr;
    const days = satrec.epochdays;

    // Mulai dari 1 Januari tahun tersebut (UTC)
    const epochDate = new Date(Date.UTC(year, 0));
    epochDate.setUTCDate(Math.floor(days)); // Hari ke-berapa

    // Hitung bagian desimal hari → jam, menit, detik
    const fractionalDay = days % 1;
    const totalSeconds = Math.floor(fractionalDay * 24 * 60 * 60);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    epochDate.setUTCHours(hours, minutes, seconds);

    // Format output ke "YYYY-MM-DD HH:mm:ss UTC"
    const formatted = `${epochDate.getUTCFullYear()}-${String(epochDate.getUTCMonth() + 1).padStart(
        2,
        "0"
    )}-${String(epochDate.getUTCDate()).padStart(2, "0")} ${String(
        epochDate.getUTCHours()
    ).padStart(2, "0")}:${String(epochDate.getUTCMinutes()).padStart(2, "0")}:${String(
        epochDate.getUTCSeconds()
    ).padStart(2, "0")} UTC`;

    return formatted;
}

/**
 * Menghitung posisi satu satelit tanpa observer.
 * @param {Object} satrec - Satelit TLE yang telah dikonversi ke format satrec.
 * @returns {Object} - Latitude, longitude, altitude satelit.
 */
export function getSingleSatellitePosition(satrec) {
    const now = new Date();
    const positionAndVelocity = satellite.propagate(satrec, now);

    if (!positionAndVelocity.position) {
        return { error: "Failed to compute position" };
    }

    const gmst = satellite.gstime(now);
    const geodetic = satellite.eciToGeodetic(positionAndVelocity.position, gmst);

    return {
        latitude: satellite.degreesLat(geodetic.latitude),
        longitude: satellite.degreesLong(geodetic.longitude),
        altitude: geodetic.height * 1000, // Convert km to meter
    };
}

/**
 * Menghitung posisi semua satelit.
 * @param {Array} satelliteList - Daftar semua satelit dengan TLE.
 * @returns {Array} - Array posisi semua satelit.
 */
export function getAllSatellitesPosition(satelliteList) {
    const now = new Date();
    return satelliteList.map((sat) => {
        const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);
        return {
            name: sat.name,
            ...getSingleSatellitePosition(satrec),
        };
    });
}

/**
 * Menghitung posisi satelit relatif ke observer.
 * @param {Object} satrec - Satelit TLE yang telah dikonversi ke format satrec.
 * @param {Object} observer - Lokasi observer (latitude, longitude, altitude).
 * @returns {Object} - Posisi satelit dan relatif ke observer.
 */
export function getSatellitePositionForObserver(satrec, observer) {
    const now = new Date();
    const positionAndVelocity = satellite.propagate(satrec, now);

    if (!positionAndVelocity.position) {
        return { error: "Failed to compute position" };
    }

    const gmst = satellite.gstime(now);
    const geodetic = satellite.eciToGeodetic(positionAndVelocity.position, gmst);

    const observerGd = {
        latitude: satellite.degreesToRadians(observer.latitude),
        longitude: satellite.degreesToRadians(observer.longitude),
        height: observer.altitude / 1000, // Convert meter to km
    };

    const observerEcf = satellite.geodeticToEcf(observerGd);
    const positionEcf = satellite.eciToEcf(positionAndVelocity.position, gmst);
    const lookAngles = satellite.ecfToLookAngles(observerGd, positionEcf);

    return {
        satelliteLatitude: satellite.degreesLat(geodetic.latitude),
        satelliteLongitude: satellite.degreesLong(geodetic.longitude),
        satelliteAltitude: geodetic.height,

        azimuth: satellite.radiansToDegrees(lookAngles.azimuth),
        elevation: satellite.radiansToDegrees(lookAngles.elevation),
        range: lookAngles.rangeSat, // Convert km to meter
    };
}

/**
 * Menghitung posisi orbit satelit selama satu periode orbit relatif ke observer.
 * @param {Object} satrec - Satelit TLE yang telah dikonversi ke format satrec.
 * @param {Object} observer - Lokasi observer (latitude, longitude, altitude).
 * @param {Date} startTime - Waktu mulai perhitungan.
 * @param {number} timeStep - Langkah waktu dalam milidetik (misalnya, 10000 untuk 10 detik).
 * @returns {Array} - Array posisi satelit (latitude, longitude, altitude, azimuth, elevation, range).
 */
export function getSatelliteOrbitPositionsForObserver(satrec, observer, startTime, timeStep) {
    const observerGd = {
        latitude: satellite.degreesToRadians(observer.latitude),
        longitude: satellite.degreesToRadians(observer.longitude),
        height: observer.altitude / 1000, // Convert meter to km
    };

    // Hitung mean motion (revolusi per hari)
    const meanMotion = satrec.no * (1440 / (2 * Math.PI)); // Konversi radian/menit ke rev/day
    const orbitalPeriodMinutes = 1440 / meanMotion; // Periode orbit dalam menit (1440 menit = 1 hari)
    const orbitalPeriodSeconds = orbitalPeriodMinutes * 60; // Konversi ke detik
    console.log("Orbital Period (seconds):", orbitalPeriodSeconds);
    const endTime = new Date(startTime.getTime() + orbitalPeriodSeconds * 1000); // Waktu akhir = startTime + 1 periode orbit
    console.log("End Time:", endTime.toISOString());

    const orbitPositions = [];

    for (let t = startTime.getTime(); t <= endTime.getTime(); t += timeStep) {
        const time = new Date(t);
        time.setMilliseconds(0); // Reset milidetik untuk konsistensi

        const positionAndVelocity = satellite.propagate(satrec, time);
        if (!positionAndVelocity.position) {
            console.error(`Failed to compute position at ${time.toISOString()}`);
            continue;
        }

        const gmst = satellite.gstime(time);
        const geodetic = satellite.eciToGeodetic(positionAndVelocity.position, gmst);
        const positionEcf = satellite.eciToEcf(positionAndVelocity.position, gmst);
        const lookAngles = satellite.ecfToLookAngles(observerGd, positionEcf);

        orbitPositions.push({
            time: time.toISOString(),
            satelliteLatitude: satellite.degreesLat(geodetic.latitude),
            satelliteLongitude: satellite.degreesLong(geodetic.longitude),
            satelliteAltitude: geodetic.height * 1000, // Convert km to meter
            azimuth: satellite.radiansToDegrees(lookAngles.azimuth),
            elevation: satellite.radiansToDegrees(lookAngles.elevation),
            range: lookAngles.rangeSat * 1000, // Convert km to meter
        });
    }

    return orbitPositions;
}

// Service untuk menghitung pass satelit relatif ke observer
export function getSatellitePassesForObserver(startTime, endTime, timeStep, satrec, observer) {
    const observerGd = {
        latitude: satellite.degreesToRadians(observer.latitude),
        longitude: satellite.degreesToRadians(observer.longitude),
        height: observer.altitude,
    };

    const passes = [];
    let passActive = false;
    let currentPass = {};

    for (let t = startTime.getTime(); t <= endTime.getTime(); t += timeStep) {
        const time = new Date(t);
        time.setMilliseconds(0);
        const positionAndVelocity = satellite.propagate(satrec, time);
        if (!positionAndVelocity.position) continue;

        const gmst = satellite.gstime(time);
        const positionEcf = satellite.eciToEcf(positionAndVelocity.position, gmst);

        const lookAngles = satellite.ecfToLookAngles(observerGd, positionEcf);
        const elevationDeg = satellite.radiansToDegrees(lookAngles.elevation);
        const azimuthDeg = satellite.radiansToDegrees(lookAngles.azimuth);
        const rangeKm = lookAngles.rangeSat;

        if (elevationDeg >= 0 && !passActive) {
            passActive = true;
            currentPass = {
                riseTime: time.toISOString(),
                riseAz: azimuthDeg,
                riseEl: elevationDeg,
                riseRange: rangeKm,
                maxElevation: elevationDeg,
                maxElevationTime: time.toISOString(),
            };
        } else if (elevationDeg >= 0 && passActive) {
            if (elevationDeg > currentPass.maxElevation) {
                currentPass.maxElevation = elevationDeg;
                currentPass.maxElevationTime = time.toISOString();
            }
        } else if (elevationDeg < 0 && passActive) {
            currentPass.setTime = time.toISOString();
            currentPass.setAz = azimuthDeg;
            currentPass.setEl = elevationDeg;
            currentPass.setRange = rangeKm;
            passes.push(currentPass);
            passActive = false;
            currentPass = {};
        }
    }

    return passes;
}
