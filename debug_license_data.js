// ===================================================================
// DEBUG SCRIPT - Check License Data Structure
// ===================================================================

import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

async function debugLicenseData() {
    let connection;

    try {
        // Connect to database
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || "127.0.0.1",
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "semangka",
            database: process.env.DB_NAME || "license_app",
        });

        console.log("✅ Connected to database");

        // Check users table structure
        console.log("\n=== USERS TABLE STRUCTURE ===");
        const [userStructure] = await connection.execute("DESCRIBE users");
        console.table(userStructure);

        // Check current users data
        console.log("\n=== USERS DATA ===");
        const [users] = await connection.execute(
            "SELECT id, full_name, email, institution, user_type, country FROM users"
        );
        console.table(users);

        // Check licenses table structure
        console.log("\n=== LICENSES TABLE STRUCTURE ===");
        const [licenseStructure] = await connection.execute("DESCRIBE licenses");
        console.table(licenseStructure);

        // Check current licenses with user data
        console.log("\n=== LICENSES WITH USER DATA ===");
        const [licenses] = await connection.execute(`
      SELECT 
        l.license_key,
        p.name as product_name,
        u.full_name as user_name,
        u.user_type,
        l.status,
        l.max_activations,
        l.valid_until,
        l.created_at
      FROM licenses l
      LEFT JOIN products p ON l.product_id = p.id 
      LEFT JOIN users u ON l.user_id = u.id 
      ORDER BY l.created_at DESC
    `);
        console.table(licenses);

        // Check activations table structure
        console.log("\n=== ACTIVATIONS TABLE STRUCTURE ===");
        const [activationStructure] = await connection.execute("DESCRIBE activations");
        console.table(activationStructure);

        // Check if there are any activations
        console.log("\n=== CURRENT ACTIVATIONS ===");
        const [activations] = await connection.execute(`
      SELECT 
        a.id,
        a.license_id,
        l.license_key,
        a.motherboard_serial,
        a.mac_address,
        a.is_active,
        a.created_at
      FROM activations a
      LEFT JOIN licenses l ON a.license_id = l.id
      ORDER BY a.created_at DESC
      LIMIT 10
    `);
        console.table(activations);
    } catch (error) {
        console.error("❌ Database Error:", error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log("\n✅ Database connection closed");
        }
    }
}

// Run the debug script
debugLicenseData().catch(console.error);
