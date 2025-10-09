// ===================================================================
// SCRIPT - Reactivate License to Get Updated Data with user_type
// ===================================================================

import { ActivationService } from "./src/services/activationService.js";

async function reactivateLicense() {
    try {
        console.log("🔄 Starting license reactivation process...\n");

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

        // Step 1: Get current license info
        console.log("📄 Current license info:");
        const currentInfo = activationService.getLicenseInfo();
        if (currentInfo) {
            console.log(`  License Key: ${currentInfo.license_key}`);
            console.log(`  User: ${currentInfo.user_name}`);
            console.log(`  User Type: ${currentInfo.user_type || "MISSING"}`);
        }

        // Step 2: Deactivate current license
        console.log("\n🔴 Deactivating current license...");
        const deactivationResult = await activationService.deactivateLicense();
        console.log("Deactivation result:", deactivationResult.success ? "SUCCESS" : "FAILED");

        if (deactivationResult.success) {
            // Step 3: Reactivate with the same license key
            const licenseKey = currentInfo.license_key;
            console.log(`\n🔵 Reactivating license: ${licenseKey}`);

            const activationResult = await activationService.activateLicense(licenseKey);
            console.log("Activation result:", activationResult.success ? "SUCCESS" : "FAILED");

            if (activationResult.success) {
                // Step 4: Check updated license info
                console.log("\n✅ Updated license info:");
                const updatedInfo = activationService.getLicenseInfo();
                console.log(JSON.stringify(updatedInfo, null, 2));

                if (updatedInfo && updatedInfo.user_type) {
                    console.log(
                        `\n🎉 SUCCESS! user_type is now available: ${updatedInfo.user_type}`
                    );
                } else {
                    console.log("\n❌ user_type is still missing!");
                }
            } else {
                console.log("❌ Reactivation failed:", activationResult.error);
            }
        } else {
            console.log("❌ Deactivation failed:", deactivationResult.error);
        }
    } catch (error) {
        console.error("❌ Error:", error.message);
        console.error("Stack trace:", error.stack);
    }
}

// Run the script
reactivateLicense().catch(console.error);
