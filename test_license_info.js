// ===================================================================
// DEBUG SCRIPT - Test getLicenseInfo() Function
// ===================================================================

import { ActivationService } from "./src/services/activationService.js";

async function testGetLicenseInfo() {
    try {
        // Initialize activation service
        const activationService = new ActivationService({
            database: {
                host: "127.0.0.1",
                port: 3306,
                user: "root",
                password: "semangka",
                database: "license_app",
            },
            appName: "OrSync",
            appVersion: "25.0.0",
        });

        console.log("🔍 Testing getLicenseInfo() function...\n");

        // Test 1: Check if license is activated
        const isActivated = await activationService.isLicenseActivated();
        console.log("✅ Is License Activated:", isActivated);

        if (isActivated) {
            // Test 2: Get license info
            const licenseInfo = activationService.getLicenseInfo();
            console.log("\n📄 License Info from getLicenseInfo():");
            console.log(JSON.stringify(licenseInfo, null, 2));

            // Test 3: Verify license
            console.log("\n🔐 Verifying license...");
            const verification = await activationService.verifyLicense();
            console.log("Verification result:", JSON.stringify(verification, null, 2));
        } else {
            console.log("❌ No license is currently activated");
            console.log("💡 Try activating with one of these license keys:");
            console.log("   - 0E0B-2AC8-EE1D-2ED9");
            console.log("   - F441-B2D2-1AAD-9A77");
            console.log("   - 221D-E548-DB36-83F1");
        }
    } catch (error) {
        console.error("❌ Error:", error.message);
        console.error("Stack trace:", error.stack);
    }
}

// Run the test
testGetLicenseInfo().catch(console.error);
