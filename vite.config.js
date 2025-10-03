import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    base: "./", // Important for Electron to load assets correctly in production
    server: {
        port: 5177, // OrSync port (avoiding conflicts)
        strictPort: true, // Exit if port is already in use (to avoid confusion)
        host: "localhost",
    },
});
