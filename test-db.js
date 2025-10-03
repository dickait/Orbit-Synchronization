// Test database connection
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

async function testDatabaseConnection() {
    try {
        console.log("Testing database connection...");

        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || "127.0.0.1",
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "semangka",
            database: process.env.DB_NAME || "license_app",
        });

        console.log("✅ Database connected successfully");

        // Test tables exist
        const [tables] = await connection.execute("SHOW TABLES");
        console.log("📋 Tables in database:");
        tables.forEach((table) => {
            console.log(`  - ${Object.values(table)[0]}`);
        });

        // Test licenses table structure
        console.log("\n📋 Licenses table structure:");
        const [licensesCols] = await connection.execute("DESCRIBE licenses");
        licensesCols.forEach((col) => {
            console.log(`  - ${col.Field} (${col.Type})`);
        });

        // Test activations table structure
        console.log("\n📋 Activations table structure:");
        const [activationsCols] = await connection.execute("DESCRIBE activations");
        activationsCols.forEach((col) => {
            console.log(`  - ${col.Field} (${col.Type})`);
        });

        // Test sample licenses
        console.log("\n🔑 Sample licenses:");
        const [licenses] = await connection.execute(
            "SELECT license_key, status FROM licenses LIMIT 5"
        );
        licenses.forEach((license) => {
            console.log(`  - ${license.license_key} (${license.status})`);
        });

        await connection.end();
        console.log("\n✅ Database test completed successfully!");
    } catch (error) {
        console.error("❌ Database test failed:", error.message);
        process.exit(1);
    }
}

testDatabaseConnection();
