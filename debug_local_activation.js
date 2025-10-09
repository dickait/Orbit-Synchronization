// ===================================================================
// DEBUG SCRIPT - Check Local Activation File Content
// ===================================================================

import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";

async function debugLocalActivationFile() {
    try {
        const activationPath = path.join(os.homedir(), ".app-license");
        const activationFile = path.join(activationPath, "activation.json");

        console.log("🔍 Checking local activation file...");
        console.log("📁 Path:", activationFile);

        // Check if file exists
        try {
            await fs.access(activationFile);
            console.log("✅ Activation file exists");
        } catch (error) {
            console.log("❌ Activation file does not exist");
            return;
        }

        // Read raw file content
        const rawContent = await fs.readFile(activationFile, "utf8");
        console.log("\n📄 Raw file content:");
        console.log(rawContent);

        // Try to decrypt (using the same method as ActivationService)
        try {
            const decryptData = (encryptedData) => {
                const algorithm = "aes-256-cbc";
                const key = crypto.createHash("sha256").update("celestia-activation-key").digest();

                const textParts = encryptedData.split(":");
                const iv = Buffer.from(textParts.shift(), "hex");
                const encryptedText = Buffer.from(textParts.join(":"), "hex");

                const decipher = crypto.createDecipher(algorithm, key);
                let decrypted = decipher.update(encryptedText, null, "utf8");
                decrypted += decipher.final("utf8");

                return decrypted;
            };

            const decryptedContent = decryptData(rawContent);
            const activationData = JSON.parse(decryptedContent);

            console.log("\n🔓 Decrypted activation data:");
            console.log(JSON.stringify(activationData, null, 2));

            // Check if user_type is present
            if (activationData.user_type) {
                console.log(`\n✅ user_type found: ${activationData.user_type}`);
            } else {
                console.log("\n❌ user_type NOT found in activation data");
                console.log("🔍 Available fields:");
                console.log(Object.keys(activationData));
            }
        } catch (decryptError) {
            console.log("\n❌ Failed to decrypt activation file:", decryptError.message);
        }
    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

// Run the debug script
debugLocalActivationFile().catch(console.error);
