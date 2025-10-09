// Script untuk menambahkan user_type ke activationService.js
import fs from "fs/promises";

async function addUserTypeToActivationService() {
    try {
        const filePath = "./src/services/activationService.js";
        let content = await fs.readFile(filePath, "utf8");

        // Pattern untuk mengganti user_name: license.user_name yang diikuti oleh koma atau }
        // dengan menambahkan user_type setelahnya
        const patterns = [
            // Pattern 1: user_name: license.user_name,\n (diikuti field lain)
            {
                search: /(\s+)user_name: license\.user_name,(\s*)(.*?:)/g,
                replace: "$1user_name: license.user_name,$2user_type: license.user_type,$2$3:",
            },
            // Pattern 2: user_name: license.user_name,\n} (diikuti closing brace)
            {
                search: /(\s+)user_name: license\.user_name,(\s*)(})/g,
                replace: "$1user_name: license.user_name,$2user_type: license.user_type,$2$3",
            },
        ];

        // Apply all patterns
        patterns.forEach((pattern, index) => {
            const matches = content.match(pattern.search);
            if (matches) {
                console.log(`Found ${matches.length} matches for pattern ${index + 1}`);
                content = content.replace(pattern.search, pattern.replace);
            }
        });

        // Write back to file
        await fs.writeFile(filePath, content, "utf8");
        console.log("✅ Successfully added user_type to all locations");
    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

addUserTypeToActivationService();
