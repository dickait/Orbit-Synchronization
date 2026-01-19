import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

async function findUnactivatedLicense() {
  console.log("=== Finding Unactivated License ===\n");

  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT,
    });

    // Find licenses that haven't been activated on any device yet
    const [licenses] = await connection.query(`
      SELECT 
        l.id,
        l.license_key,
        l.status,
        l.max_activations,
        COUNT(a.id) as current_activations
      FROM licenses l
      LEFT JOIN activations a ON l.id = a.license_id AND a.is_active = 1
      GROUP BY l.id
      HAVING current_activations < l.max_activations
      LIMIT 5
    `);

    console.log("Available licenses for activation:\n");
    licenses.forEach((lic) => {
      console.log(`License: ${lic.license_key}`);
      console.log(`  - Status: ${lic.status}`);
      console.log(`  - Activations: ${lic.current_activations}/${lic.max_activations}`);
      console.log("");
    });

    if (licenses.length === 0) {
      console.log("✗ No licenses available for activation!");
      console.log("\nAll licenses are either:");
      console.log("- Expired");
      console.log("- Reached max activations");
      console.log("- Already used");
    }
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }

  process.exit(0);
}

findUnactivatedLicense();
