import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/tests/setup.js",
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (
              id.includes("react-dom") ||
              id.includes("react-router") ||
              id.includes("/react/") ||
              id.includes("\\react\\")
            ) {
              return "react-vendor";
            }
            if (id.includes("@tanstack/react-query")) {
              return "tanstack-vendor";
            }
            if (
              id.includes("lucide-react") ||
              id.includes("framer-motion") ||
              id.includes("react-toastify")
            ) {
              return "ui-vendor";
            }
            if (id.includes("@reduxjs") || id.includes("redux")) {
              return "vendor-redux";
            }
            if (id.includes("recharts") || id.includes("d3-")) {
              return "vendor-recharts";
            }
            if (id.includes("@paypal")) {
              return "vendor-paypal";
            }
            if (id.includes("socket.io-client")) {
              return "vendor-socket";
            }
            if (id.includes("i18next")) {
              return "vendor-i18n";
            }
            if (id.includes("radix-ui") || id.includes("cmdk")) {
              return "vendor-radix";
            }
            if (id.includes("react-hook-form") || id.includes("@hookform") || id.includes("/zod/") || id.includes("\\zod\\")) {
              return "vendor-forms";
            }
            if (id.includes("axios")) {
              return "vendor-axios";
            }
            if (id.includes("/three/") || id.includes("\\three\\")) {
              return "vendor-three";
            }
          }
        },
      },
    },
  },
});
