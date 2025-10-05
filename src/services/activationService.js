/**
 * ========================================
 * CELESTIA KEY - ACTIVATION SERVICE
 * ========================================
 *
 * Service untuk mengaktifkan dan mengelola license key di aplikasi client.
 * File ini berisi semua fungsi yang diperlukan untuk implementasi sistem
 * aktivasi license di aplikasi A.
 *
 * FLOW AKTIVASI:
 * 1. User memasukkan license key
 * 2. Validasi format license key
 * 3. Generate hardware fingerprint
 * 4. Kirim request aktivasi ke server
 * 5. Simpan activation data jika sukses
 * 6. Verifikasi license secara berkala
 *
 * DEPENDENCIES:
 * - crypto (Node.js built-in)
 * - os (Node.js built-in)
 * - fs (Node.js built-in)
 * - path (Node.js built-in)
 * - mysql2 (untuk koneksi database MySQL)
 *
 * @version 1.0.0
 * @author CelestiaKey System
 */

import crypto from "crypto";
import os from "os";
import fs from "fs/promises";
import path from "path";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class ActivationService {
    constructor(config = {}) {
        // Konfigurasi default
        this.config = {
            // Database configuration
            database: {
                host: config.database?.host || process.env.DB_HOST || "127.0.0.1",
                port: config.database?.port || process.env.DB_PORT || 3306,
                user: config.database?.user || process.env.DB_USER || "root",
                password: config.database?.password || process.env.DB_PASSWORD || "",
                database: config.database?.database || process.env.DB_NAME || "license_app",
                connectTimeout: config.database?.connectTimeout || 10000,
                acquireTimeout: config.database?.acquireTimeout || 10000,
                timeout: config.database?.timeout || 10000,
            },

            // Path untuk menyimpan file activation
            activationPath: config.activationPath || path.join(os.homedir(), ".app-license"),

            // Nama file activation
            activationFile: config.activationFile || "activation.json",

            // Interval check license (dalam milidetik)
            checkInterval: config.checkInterval || 24 * 60 * 60 * 1000, // 24 jam

            // Aplikasi info
            appName: config.appName || "OrSync",
            appVersion: config.appVersion || "25.0.0",
        };

        // State internal
        this.isActivated = false;
        this.licenseData = null;
        this.deviceFingerprint = null;
        this.lastCheck = null;
        this.dbConnection = null;
    }

    /**
     * ========================================
     * HARDWARE FINGERPRINTING
     * ========================================
     *
     * Generate unique device fingerprint berdasarkan:
     * - CPU info
     * - Network interfaces
     * - System info
     * - Disk info
     */
    async generateHardwareFingerprint() {
        try {
            const components = [];

            // CPU Information
            const cpus = os.cpus();
            if (cpus && cpus.length > 0) {
                components.push(`cpu:${cpus[0].model}`);
                components.push(`cores:${cpus.length}`);
            }

            // Network Interfaces (MAC Address)
            const networks = os.networkInterfaces();
            const macAddresses = [];
            for (const name of Object.keys(networks)) {
                for (const net of networks[name]) {
                    if (net.mac && net.mac !== "00:00:00:00:00:00") {
                        macAddresses.push(net.mac);
                    }
                }
            }
            if (macAddresses.length > 0) {
                components.push(`mac:${macAddresses.sort()[0]}`);
            }

            // System Information
            components.push(`platform:${os.platform()}`);
            components.push(`arch:${os.arch()}`);
            components.push(`hostname:${os.hostname()}`);

            // Memory
            components.push(`memory:${Math.floor(os.totalmem() / 1024 / 1024)}`);

            // Generate SHA-256 hash
            const fingerprint = crypto
                .createHash("sha256")
                .update(components.join("|"))
                .digest("hex");

            this.deviceFingerprint = fingerprint;
            return fingerprint;
        } catch (error) {
            console.error("Error generating hardware fingerprint:", error);
            throw new Error("Failed to generate device fingerprint");
        }
    }

    /**
     * ========================================
     * LICENSE KEY VALIDATION
     * ========================================
     */
    validateLicenseKeyFormat(licenseKey) {
        if (!licenseKey || typeof licenseKey !== "string") {
            return { valid: false, error: "License key is required" };
        }

        // Format: XXXX-XXXX-XXXX-XXXX (contoh)
        const keyPattern = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

        if (!keyPattern.test(licenseKey)) {
            return {
                valid: false,
                error: "Invalid license key format. Expected: XXXX-XXXX-XXXX-XXXX",
            };
        }

        return { valid: true };
    }

    /**
     * ========================================
     * ACTIVATION PROCESS
     * ========================================
     */
    async activateLicense(licenseKey) {
        try {
            console.log("Starting license activation process...");

            // 1. Validasi format license key
            const validation = this.validateLicenseKeyFormat(licenseKey);
            if (!validation.valid) {
                throw new Error(validation.error);
            }

            // 2. Generate hardware fingerprint
            const fingerprint = await this.generateHardwareFingerprint();
            console.log("Hardware fingerprint generated:", fingerprint.substring(0, 8) + "...");

            // 3. Prepare activation request
            const activationRequest = {
                license_key: licenseKey,
                device_fingerprint: fingerprint,
                device_name: os.hostname(),
                app_name: this.config.appName,
                app_version: this.config.appVersion,
                platform: os.platform(),
                arch: os.arch(),
                activated_at: new Date().toISOString(),
            };

            // 4. Send activation request to database
            console.log("Processing activation in database...");
            const response = await this.activateLicenseInDatabase(activationRequest);

            if (response.success) {
                // 5. Save activation data locally
                await this.saveActivationData({
                    ...response.data,
                    device_fingerprint: fingerprint,
                    activated_at: new Date().toISOString(),
                    last_verified: new Date().toISOString(),
                });

                this.isActivated = true;
                this.licenseData = response.data;

                console.log("License activated successfully!");
                return {
                    success: true,
                    message: "License activated successfully",
                    data: response.data,
                };
            } else {
                throw new Error(response.error || "Activation failed");
            }
        } catch (error) {
            console.error("License activation failed:", error.message);
            return {
                success: false,
                error: error.message,
            };
        }
    }

    /**
     * ========================================
     * DATABASE CONNECTION
     * ========================================
     */
    async connectToDatabase() {
        try {
            if (this.dbConnection) {
                // Test existing connection
                await this.dbConnection.ping();
                return this.dbConnection;
            }

            console.log("Connecting to database...");
            this.dbConnection = await mysql.createConnection(this.config.database);

            console.log("Database connected successfully");
            return this.dbConnection;
        } catch (error) {
            console.error("Database connection failed:", error);
            throw new Error("Failed to connect to license database: " + error.message);
        }
    }

    async closeDatabaseConnection() {
        if (this.dbConnection) {
            await this.dbConnection.end();
            this.dbConnection = null;
        }
    }

    /**
     * ========================================
     * DATABASE OPERATIONS
     * ========================================
     */
    async activateLicenseInDatabase(requestData) {
        const connection = await this.connectToDatabase();

        try {
            await connection.beginTransaction();

            // 1. Cek apakah license key valid dan tersedia
            const [licenseRows] = await connection.execute(
                `SELECT l.*, p.name as product_name, u.full_name as user_name 
                 FROM licenses l 
                 LEFT JOIN products p ON l.product_id = p.id 
                 LEFT JOIN users u ON l.user_id = u.id 
                 WHERE l.license_key = ? AND l.status = 'active'`,
                [requestData.license_key]
            );

            if (licenseRows.length === 0) {
                throw new Error("Invalid or inactive license key");
            }

            const license = licenseRows[0];

            // 2. Cek apakah license sudah expired
            if (license.valid_until && new Date(license.valid_until) < new Date()) {
                throw new Error("License has expired");
            }

            // 3. Cek apakah device sudah pernah aktivasi
            const hardwareIdBuffer = Buffer.from(requestData.device_fingerprint, "hex");
            const [existingActivations] = await connection.execute(
                "SELECT * FROM activations WHERE license_id = ? AND hardware_id = ?",
                [license.id, hardwareIdBuffer]
            );

            if (existingActivations.length > 0) {
                const activation = existingActivations[0];

                if (activation.is_active === 1) {
                    // Sudah aktif, return data yang ada
                    await connection.commit();
                    return {
                        success: true,
                        message: "Device already activated",
                        data: {
                            ...license,
                            activation_id: activation.id,
                            device_fingerprint: requestData.device_fingerprint,
                            activated_at: activation.created_at,
                        },
                    };
                } else {
                    // Reaktivasi device yang sebelumnya di-deactivate
                    await connection.execute(
                        `UPDATE activations 
                         SET is_active = 1 
                         WHERE id = ?`,
                        [activation.id]
                    );
                }
            } else {
                // 4. Cek jumlah aktivasi yang sudah ada
                const [activeCount] = await connection.execute(
                    "SELECT COUNT(*) as count FROM activations WHERE license_id = ? AND is_active = 1",
                    [license.id]
                );

                if (activeCount[0].count >= license.max_activations) {
                    throw new Error(`Maximum activations reached (${license.max_activations})`);
                }

                // 5. Buat aktivasi baru
                const hardwareIdBuffer = Buffer.from(requestData.device_fingerprint, "hex");
                await connection.execute(
                    `INSERT INTO activations 
                     (license_id, hardware_id, motherboard_serial, mac_address, is_active) 
                     VALUES (?, ?, ?, ?, 1)`,
                    [
                        license.id,
                        hardwareIdBuffer,
                        requestData.device_name || "Unknown",
                        requestData.device_fingerprint.substring(0, 17), // Use part of fingerprint as MAC
                    ]
                );
            }

            // Note: active_activations count can be calculated dynamically when needed

            await connection.commit();

            return {
                success: true,
                message: "License activated successfully",
                data: {
                    ...license,
                    device_fingerprint: requestData.device_fingerprint,
                    activated_at: new Date().toISOString(),
                },
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        }
    }

    /**
     * ========================================
     * LOCAL DATA MANAGEMENT
     * ========================================
     */
    async saveActivationData(activationData) {
        try {
            // Ensure directory exists
            await fs.mkdir(this.config.activationPath, { recursive: true });

            // Encrypt activation data (optional, untuk security)
            const encryptedData = this.encryptData(JSON.stringify(activationData));

            const filePath = path.join(this.config.activationPath, this.config.activationFile);
            await fs.writeFile(filePath, encryptedData, "utf8");

            console.log("Activation data saved successfully");
        } catch (error) {
            console.error("Failed to save activation data:", error);
            throw new Error("Failed to save activation data");
        }
    }

    async loadActivationData() {
        try {
            const filePath = path.join(this.config.activationPath, this.config.activationFile);
            const encryptedData = await fs.readFile(filePath, "utf8");

            // Decrypt data
            const decryptedData = this.decryptData(encryptedData);
            const activationData = JSON.parse(decryptedData);

            this.licenseData = activationData;
            this.isActivated = true;

            return activationData;
        } catch (error) {
            // File tidak ada atau corrupt
            this.isActivated = false;
            this.licenseData = null;
            return null;
        }
    }

    /**
     * ========================================
     * ENCRYPTION/DECRYPTION
     * ========================================
     */
    encryptData(data) {
        try {
            // Simple encryption dengan base64 + rotation
            // Untuk production, gunakan crypto yang lebih kuat
            const key = this.deviceFingerprint || "default-key";
            const cipher = crypto.createCipher("aes256", key);
            let encrypted = cipher.update(data, "utf8", "hex");
            encrypted += cipher.final("hex");
            return encrypted;
        } catch (error) {
            // Fallback: simple base64
            return Buffer.from(data).toString("base64");
        }
    }

    decryptData(encryptedData) {
        try {
            const key = this.deviceFingerprint || "default-key";
            const decipher = crypto.createDecipher("aes256", key);
            let decrypted = decipher.update(encryptedData, "hex", "utf8");
            decrypted += decipher.final("utf8");
            return decrypted;
        } catch (error) {
            // Fallback: simple base64
            return Buffer.from(encryptedData, "base64").toString("utf8");
        }
    }

    /**
     * ========================================
     * LICENSE VERIFICATION
     * ========================================
     */
    async verifyLicense() {
        try {
            // Load activation data jika belum ada
            if (!this.licenseData) {
                await this.loadActivationData();
            }

            if (!this.licenseData) {
                return {
                    valid: false,
                    error: "No activation found",
                    code: "NOT_ACTIVATED",
                };
            }

            // Check expiry date
            if (this.licenseData.valid_until) {
                const expiryDate = new Date(this.licenseData.valid_until);
                const now = new Date();

                if (now > expiryDate) {
                    return {
                        valid: false,
                        error: "License has expired",
                        code: "EXPIRED",
                        expiredAt: expiryDate.toISOString(),
                    };
                }
            }

            // Check license status
            if (this.licenseData.status !== "active") {
                return {
                    valid: false,
                    error: `License is ${this.licenseData.status}`,
                    code: "INACTIVE",
                };
            }

            // Verify hardware fingerprint
            const currentFingerprint = await this.generateHardwareFingerprint();
            if (currentFingerprint !== this.licenseData.device_fingerprint) {
                return {
                    valid: false,
                    error: "Hardware fingerprint mismatch",
                    code: "HARDWARE_CHANGED",
                };
            }

            // Always check online untuk memastikan is_active status
            // karena status bisa berubah kapan saja dari admin panel
            console.log("🔍 Performing online license verification...");
            const onlineVerification = await this.verifyLicenseOnline();

            if (onlineVerification.offline) {
                console.warn("⚠️ Online verification failed, using offline mode");
            } else if (onlineVerification.valid) {
                console.log("✅ Online license verification passed");
            } else {
                console.warn("❌ Online license verification failed:", onlineVerification.code);
                return onlineVerification;
            }

            // Update last check time
            this.lastCheck = new Date();
            await this.updateLastVerified();

            return {
                valid: true,
                license: this.licenseData,
                lastChecked: this.lastCheck.toISOString(),
            };
        } catch (error) {
            console.error("License verification failed:", error);
            return {
                valid: false,
                error: error.message,
                code: "VERIFICATION_ERROR",
            };
        }
    }

    shouldCheckOnline() {
        if (!this.lastCheck) return true;

        const now = new Date();
        const timeSinceLastCheck = now - this.lastCheck;

        return timeSinceLastCheck > this.config.checkInterval;
    }

    async verifyLicenseOnline() {
        try {
            const connection = await this.connectToDatabase();

            // Verify license di database
            const [licenseRows] = await connection.execute(
                `SELECT l.*, p.name as product_name, u.full_name as user_name 
                 FROM licenses l 
                 LEFT JOIN products p ON l.product_id = p.id 
                 LEFT JOIN users u ON l.user_id = u.id 
                 WHERE l.license_key = ?`,
                [this.licenseData.license_key]
            );

            if (licenseRows.length === 0) {
                return {
                    valid: false,
                    error: "License not found in database",
                    code: "NOT_FOUND",
                };
            }

            const license = licenseRows[0];

            // Check license status
            if (license.status !== "active") {
                return {
                    valid: false,
                    error: `License is ${license.status}`,
                    code: "INACTIVE",
                };
            }

            // Check expiry
            if (license.valid_until && new Date(license.valid_until) < new Date()) {
                return {
                    valid: false,
                    error: "License has expired",
                    code: "EXPIRED",
                };
            }

            // Verify activation
            const hardwareIdBuffer = Buffer.from(this.licenseData.device_fingerprint, "hex");
            const [activationRows] = await connection.execute(
                `SELECT * FROM activations 
                 WHERE license_id = ? AND hardware_id = ? AND is_active = 1`,
                [license.id, hardwareIdBuffer]
            );

            if (activationRows.length === 0) {
                return {
                    valid: false,
                    error: "Device activation not found or inactive",
                    code: "NOT_ACTIVATED",
                };
            }

            // Update last verified time using updated_at column
            await connection.execute("UPDATE activations SET updated_at = NOW() WHERE id = ?", [
                activationRows[0].id,
            ]);

            return {
                valid: true,
                license: license,
                activation: activationRows[0],
            };
        } catch (error) {
            // Jika tidak bisa connect ke database, allow offline usage
            console.warn("🔌 Database verification failed, using offline mode:", error.message);

            // Check if it's a schema issue
            if (error.message.includes("Unknown column")) {
                console.warn("📋 Database schema mismatch detected. Please check table structure.");
            }

            return {
                valid: true,
                offline: true,
                error: error.message,
            };
        }
    }

    async updateLastVerified() {
        try {
            if (this.licenseData) {
                this.licenseData.last_verified = new Date().toISOString();
                await this.saveActivationData(this.licenseData);
            }
        } catch (error) {
            console.error("Failed to update last verified time:", error);
        }
    }

    /**
     * ========================================
     * DEACTIVATION
     * ========================================
     */
    async deactivateLicense() {
        try {
            if (!this.licenseData) {
                throw new Error("No active license found");
            }

            const connection = await this.connectToDatabase();
            await connection.beginTransaction();

            try {
                // Get license ID first
                const [licenseRows] = await connection.execute(
                    "SELECT id FROM licenses WHERE license_key = ?",
                    [this.licenseData.license_key]
                );

                if (licenseRows.length === 0) {
                    throw new Error("License not found");
                }

                const licenseId = licenseRows[0].id;

                // Deactivate di database
                const hardwareIdBuffer = Buffer.from(this.licenseData.device_fingerprint, "hex");
                await connection.execute(
                    `UPDATE activations 
                     SET is_active = 0, deactivation_reason = 'User deactivated' 
                     WHERE license_id = ? AND hardware_id = ? AND is_active = 1`,
                    [licenseId, hardwareIdBuffer]
                );

                // Note: active_activations count can be calculated dynamically when needed

                await connection.commit();

                // Remove local activation data
                const filePath = path.join(this.config.activationPath, this.config.activationFile);
                await fs.unlink(filePath).catch(() => {}); // Ignore error if file doesn't exist

                // Reset state
                this.isActivated = false;
                this.licenseData = null;

                return {
                    success: true,
                    message: "License deactivated successfully",
                };
            } catch (dbError) {
                await connection.rollback();
                throw dbError;
            }
        } catch (error) {
            console.error("Deactivation failed:", error);
            return {
                success: false,
                error: error.message,
            };
        }
    }

    /**
     * ========================================
     * UTILITY METHODS
     * ========================================
     */

    // Check apakah aplikasi sudah diaktivasi
    async isLicenseActivated() {
        if (this.isActivated) return true;

        const activationData = await this.loadActivationData();
        return !!activationData;
    }

    // Get license information
    getLicenseInfo() {
        return this.licenseData
            ? {
                  license_key: this.licenseData.license_key,
                  product_name: this.licenseData.product_name,
                  user_name: this.licenseData.user_name,
                  status: this.licenseData.status,
                  valid_until: this.licenseData.valid_until,
                  activated_at: this.licenseData.activated_at,
                  last_verified: this.licenseData.last_verified,
              }
            : null;
    }

    // Get device fingerprint
    async getDeviceFingerprint() {
        if (!this.deviceFingerprint) {
            await this.generateHardwareFingerprint();
        }
        return this.deviceFingerprint;
    }

    /**
     * ========================================
     * CHECK LICENSE STATUS BEFORE ACTIVATION
     * ========================================
     * Mengecek status lisensi sebelum melakukan aktivasi
     * - inactive/active: bisa diaktivasi
     * - expired: tidak bisa diaktivasi (otomatis update ke expired)
     * - revoke: tidak bisa diaktivasi
     * - not found: invalid license
     */
    async checkLicenseStatus(licenseKey) {
        try {
            console.log("🔍 Checking license status for:", licenseKey);

            // Validate license key format
            const formatValidation = this.validateLicenseKeyFormat(licenseKey);
            if (!formatValidation.valid) {
                return {
                    valid: false,
                    status: "invalid",
                    error: formatValidation.error,
                    code: "INVALID_FORMAT",
                };
            }

            // Create new connection for this check to avoid closed connection issues
            const connection = await mysql.createConnection(this.config.database);

            try {
                // Check if license exists in database
                const [licenseRows] = await connection.execute(
                    `SELECT l.*, p.name as product_name, u.full_name as user_name 
                     FROM licenses l 
                     LEFT JOIN products p ON l.product_id = p.id 
                     LEFT JOIN users u ON l.user_id = u.id 
                     WHERE l.license_key = ?`,
                    [licenseKey]
                );

                if (licenseRows.length === 0) {
                    return {
                        valid: false,
                        status: "not_found",
                        error: "License not found in database",
                        code: "LICENSE_NOT_FOUND",
                    };
                }

                const license = licenseRows[0];

                // Check if license is expired (by date)
                if (license.valid_until && new Date(license.valid_until) < new Date()) {
                    // Auto-update status to expired if not already
                    if (license.status !== "expired") {
                        await connection.execute(
                            "UPDATE licenses SET status = 'expired' WHERE id = ?",
                            [license.id]
                        );
                        console.log(`📅 License ${licenseKey} auto-updated to expired status`);
                    }

                    return {
                        valid: false,
                        status: "expired",
                        error: `License has expired on ${new Date(
                            license.valid_until
                        ).toLocaleDateString()}`,
                        code: "LICENSE_EXPIRED",
                        data: {
                            product_name: license.product_name,
                            user_name: license.user_name,
                            valid_until: license.valid_until,
                            expired_at: license.valid_until,
                        },
                    };
                }

                // Check license status
                switch (license.status) {
                    case "inactive": {
                        // Check if max activations limit reached for inactive licenses too
                        const [inactiveCount] = await connection.execute(
                            "SELECT COUNT(*) as count FROM activations WHERE license_id = ? AND is_active = 1",
                            [license.id]
                        );

                        if (inactiveCount[0].count >= license.max_activations) {
                            console.log(`❌ Maximum activations reached for inactive license ${licenseKey}: ${inactiveCount[0].count}/${license.max_activations}`);
                            return {
                                valid: false,
                                status: "max_activations_reached",
                                error: `Maximum activations reached (${inactiveCount[0].count}/${license.max_activations}). Cannot activate on more devices.`,
                                code: "MAX_ACTIVATIONS_REACHED",
                                canActivate: false,
                                data: {
                                    product_name: license.product_name,
                                    user_name: license.user_name,
                                    valid_until: license.valid_until,
                                    max_activations: license.max_activations,
                                    current_activations: inactiveCount[0].count,
                                },
                            };
                        }

                        return {
                            valid: true,
                            status: "inactive",
                            message: "License found but inactive. Can be activated.",
                            code: "LICENSE_INACTIVE",
                            canActivate: true,
                            data: {
                                product_name: license.product_name,
                                user_name: license.user_name,
                                valid_until: license.valid_until,
                                license_id: license.id,
                                max_activations: license.max_activations,
                                current_activations: inactiveCount[0].count,
                            },
                        };
                    }

                    case "active": {
                        // Check if already activated on this device
                        const deviceFingerprint = await this.generateHardwareFingerprint();
                        const hardwareIdBuffer = Buffer.from(deviceFingerprint, "hex");

                        const [activationRows] = await connection.execute(
                            "SELECT * FROM activations WHERE license_id = ? AND hardware_id = ? AND is_active = 1",
                            [license.id, hardwareIdBuffer]
                        );

                        if (activationRows.length > 0) {
                            return {
                                valid: true,
                                status: "already_active",
                                message: "License is already active on this device",
                                code: "ALREADY_ACTIVATED",
                                canActivate: false,
                                data: {
                                    product_name: license.product_name,
                                    user_name: license.user_name,
                                    valid_until: license.valid_until,
                                    activated_at: activationRows[0].created_at,
                                },
                            };
                        } else {
                            // Check if max activations limit reached before allowing activation
                            const [activeCount] = await connection.execute(
                                "SELECT COUNT(*) as count FROM activations WHERE license_id = ? AND is_active = 1",
                                [license.id]
                            );

                            if (activeCount[0].count >= license.max_activations) {
                                console.log(`❌ Maximum activations reached for license ${licenseKey}: ${activeCount[0].count}/${license.max_activations}`);
                                return {
                                    valid: false,
                                    status: "max_activations_reached",
                                    error: `Maximum activations reached (${activeCount[0].count}/${license.max_activations}). Cannot activate on more devices.`,
                                    code: "MAX_ACTIVATIONS_REACHED",
                                    canActivate: false,
                                    data: {
                                        product_name: license.product_name,
                                        user_name: license.user_name,
                                        valid_until: license.valid_until,
                                        max_activations: license.max_activations,
                                        current_activations: activeCount[0].count,
                                    },
                                };
                            }

                            return {
                                valid: true,
                                status: "active",
                                message: "License is active and can be activated on this device",
                                code: "LICENSE_ACTIVE",
                                canActivate: true,
                                data: {
                                    product_name: license.product_name,
                                    user_name: license.user_name,
                                    valid_until: license.valid_until,
                                    license_id: license.id,
                                    max_activations: license.max_activations,
                                    current_activations: activeCount[0].count,
                                },
                            };
                        }
                    }

                    case "revoked": {
                        return {
                            valid: false,
                            status: "revoked",
                            error: "License has been revoked and cannot be used",
                            code: "LICENSE_REVOKED",
                            canActivate: false,
                            data: {
                                product_name: license.product_name,
                                user_name: license.user_name,
                            },
                        };
                    }

                    case "expired": {
                        return {
                            valid: false,
                            status: "expired",
                            error: `License has expired on ${new Date(
                                license.valid_until
                            ).toLocaleDateString()}`,
                            code: "LICENSE_EXPIRED",
                            canActivate: false,
                            data: {
                                product_name: license.product_name,
                                user_name: license.user_name,
                                valid_until: license.valid_until,
                            },
                        };
                    }

                    default: {
                        return {
                            valid: false,
                            status: "unknown",
                            error: `Unknown license status: ${license.status}`,
                            code: "UNKNOWN_STATUS",
                            canActivate: false,
                        };
                    }
                }
            } finally {
                await connection.end();
            }
        } catch (error) {
            console.error("❌ License status check failed:", error);

            // Handle specific database connection errors
            if (error.message && error.message.includes("connection is in closed state")) {
                return {
                    valid: false,
                    status: "connection_error",
                    error: "Database connection error. Please try again.",
                    code: "CONNECTION_ERROR",
                };
            }

            return {
                valid: false,
                status: "error",
                error: error.message || "License status check failed",
                code: "CHECK_ERROR",
            };
        }
    }

    /**
     * ========================================
     * SMART ACTIVATE LICENSE
     * ========================================
     * Aktivasi lisensi dengan pengecekan status terlebih dahulu
     */
    async smartActivateLicense(licenseKey) {
        try {
            console.log("🚀 Smart activating license:", licenseKey);

            // Step 1: Check license status first
            const statusCheck = await this.checkLicenseStatus(licenseKey);

            if (!statusCheck.valid && !statusCheck.canActivate) {
                // Add more detailed error message for max activations reached
                if (statusCheck.code === "MAX_ACTIVATIONS_REACHED") {
                    const { current_activations, max_activations } = statusCheck.data || {};
                    return {
                        success: false,
                        error: `Maximum activations reached (${current_activations}/${max_activations}). Cannot activate on more devices.`,
                        code: statusCheck.code,
                        status: statusCheck.status,
                        data: statusCheck.data || null,
                    };
                }

                return {
                    success: false,
                    error: statusCheck.error,
                    code: statusCheck.code,
                    status: statusCheck.status,
                    data: statusCheck.data || null,
                };
            }

            if (statusCheck.status === "already_active") {
                // License already active on this device, just load it
                const activationData = {
                    license_key: licenseKey,
                    product_name: statusCheck.data.product_name,
                    user_name: statusCheck.data.user_name,
                    valid_until: statusCheck.data.valid_until,
                    device_fingerprint: await this.generateHardwareFingerprint(),
                    status: "active",
                    activated_at: statusCheck.data.activated_at,
                };

                await this.saveActivationData(activationData);
                this.licenseData = activationData;

                return {
                    success: true,
                    message: "License already activated on this device",
                    data: activationData,
                    code: "ALREADY_ACTIVATED",
                };
            }

            // Step 2: Proceed with activation for inactive/active licenses
            if (statusCheck.canActivate) {
                const deviceFingerprint = await this.generateHardwareFingerprint();
                const connection = await mysql.createConnection(this.config.database);

                try {
                    await connection.beginTransaction();

                    const licenseId = statusCheck.data.license_id;
                    const hardwareIdBuffer = Buffer.from(deviceFingerprint, "hex");

                    // Check if activation record already exists but inactive
                    const [existingActivations] = await connection.execute(
                        "SELECT * FROM activations WHERE license_id = ? AND hardware_id = ?",
                        [licenseId, hardwareIdBuffer]
                    );

                    if (existingActivations.length > 0) {
                        // Reactivate existing record
                        await connection.execute(
                            "UPDATE activations SET is_active = 1, updated_at = NOW() WHERE id = ?",
                            [existingActivations[0].id]
                        );
                        console.log("✅ Reactivated existing license record");
                    } else {
                        // Check activation limits
                        const [activeCount] = await connection.execute(
                            "SELECT COUNT(*) as count FROM activations WHERE license_id = ? AND is_active = 1",
                            [licenseId]
                        );

                        // Get max_activations from license data
                        const [licenseInfo] = await connection.execute(
                            "SELECT max_activations FROM licenses WHERE id = ?",
                            [licenseId]
                        );

                        if (activeCount[0].count >= licenseInfo[0].max_activations) {
                            throw new Error(
                                `Maximum activations reached (${licenseInfo[0].max_activations})`
                            );
                        }

                        // Create new activation
                        await connection.execute(
                            `INSERT INTO activations 
                             (license_id, hardware_id, motherboard_serial, mac_address, is_active) 
                             VALUES (?, ?, ?, ?, 1)`,
                            [
                                licenseId,
                                hardwareIdBuffer,
                                os.hostname() || "Unknown",
                                deviceFingerprint.substring(0, 17),
                            ]
                        );
                        console.log("✅ Created new license activation");
                    }

                    // Check and update license status from inactive to active if needed
                    if (statusCheck.status === "inactive") {
                        await connection.execute(
                            "UPDATE licenses SET status = 'active', updated_at = NOW() WHERE id = ?",
                            [licenseId]
                        );
                        console.log("✅ License status updated from 'inactive' to 'active' for license:", licenseKey);
                    } else if (statusCheck.status === "active") {
                        console.log("ℹ️ License was already in 'active' status, no status update needed");
                    }

                    await connection.commit();

                    // Save activation data locally
                    const activationData = {
                        license_key: licenseKey,
                        product_name: statusCheck.data.product_name,
                        user_name: statusCheck.data.user_name,
                        valid_until: statusCheck.data.valid_until,
                        device_fingerprint: deviceFingerprint,
                        status: "active",
                        activated_at: new Date().toISOString(),
                    };

                    await this.saveActivationData(activationData);
                    this.licenseData = activationData;

                    return {
                        success: true,
                        message: "License activated successfully",
                        data: activationData,
                        code: "ACTIVATION_SUCCESS",
                    };
                } catch (error) {
                    await connection.rollback();
                    throw error;
                } finally {
                    await connection.end();
                }
            }
        } catch (error) {
            console.error("❌ Smart license activation failed:", error);

            // Handle specific database connection errors
            if (error.message && error.message.includes("connection is in closed state")) {
                return {
                    success: false,
                    error: "Database connection error. Please try again.",
                    code: "CONNECTION_ERROR",
                };
            }

            return {
                success: false,
                error: error.message || "License activation failed",
                code: "ACTIVATION_ERROR",
            };
        }
    }
}

/**
 * ========================================
 * USAGE EXAMPLES
 * ========================================
 */

// Example 1: Basic Usage
async function basicUsageExample() {
    const activation = new ActivationService({
        database: {
            host: "localhost",
            port: 3306,
            user: "license_user",
            password: "your_password",
            database: "celestia_license",
        },
        appName: "MyAwesomeApp",
        appVersion: "1.0.0",
    });

    // Check if already activated
    const isActivated = await activation.isLicenseActivated();
    if (isActivated) {
        console.log("App is already activated");

        // Verify license
        const verification = await activation.verifyLicense();
        if (verification.valid) {
            console.log("License is valid");
            return true;
        } else {
            console.log("License verification failed:", verification.error);
            return false;
        }
    }

    // Activate new license
    const licenseKey = "ABCD-1234-EFGH-5678"; // From user input
    const result = await activation.activateLicense(licenseKey);

    if (result.success) {
        console.log("Activation successful!");
        return true;
    } else {
        console.log("Activation failed:", result.error);
        return false;
    }
}

// Example 2: Complete Implementation
class AppLicenseManager {
    constructor() {
        this.activation = new ActivationService({
            database: {
                host: process.env.DB_HOST || "localhost",
                port: process.env.DB_PORT || 3306,
                user: process.env.DB_USER || "root",
                password: process.env.DB_PASSWORD || "",
                database: process.env.DB_NAME || "celestia_license",
            },
            appName: "MyApp",
            appVersion: "25.0.0", // OrSync version
        });
    }

    async initialize() {
        // Check activation on app startup
        const verification = await this.activation.verifyLicense();

        if (!verification.valid) {
            if (verification.code === "NOT_ACTIVATED") {
                return this.showActivationDialog();
            } else if (verification.code === "EXPIRED") {
                return this.showLicenseExpiredDialog();
            } else {
                return this.showLicenseErrorDialog(verification.error);
            }
        }

        return true; // License is valid
    }

    async showActivationDialog() {
        // Implementation untuk menampilkan dialog aktivasi
        // Return true jika berhasil aktivasi, false jika dibatalkan
    }

    async showLicenseExpiredDialog() {
        // Implementation untuk menampilkan dialog license expired
    }

    async showLicenseErrorDialog(error) {
        // Implementation untuk menampilkan dialog error
    }
}

/**
 * ========================================
 * EXPORT
 * ========================================
 */
export { ActivationService, AppLicenseManager };

/**
 * ========================================
 * INTEGRATION NOTES
 * ========================================
 *
 * 1. DATABASE TABLES YANG DIPERLUKAN:
 *    - licenses: berisi license keys dan info
 *    - activations: berisi device activations
 *    - users: berisi informasi user
 *    - products: berisi informasi produk
 *
 * 2. DATABASE CONNECTION:
 *    - Gunakan mysql2 package
 *    - Set connection timeout yang sesuai
 *    - Handle connection pooling untuk production
 *
 * 3. IMPLEMENTASI DI APLIKASI A:
 *    - Import ActivationService
 *    - Konfigurasi database connection
 *    - Panggil verifyLicense() di startup
 *    - Handle error codes dengan UI yang sesuai
 *
 * 4. SECURITY CONSIDERATIONS:
 *    - Gunakan SSL untuk koneksi database
 *    - Encrypt activation files lokal
 *    - Validasi hardware fingerprint
 *    - Protect database credentials
 *    - Use database user dengan minimal privileges
 *
 * 5. OFFLINE SUPPORT:
 *    - Simpan last verification time
 *    - Allow offline usage dalam periode tertentu
 *    - Reconnect ke database saat online kembali
 *    - Graceful fallback saat database tidak tersedia
 *
 * 6. INSTALASI DEPENDENCIES:
 *    npm install mysql2
 */
