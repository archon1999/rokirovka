import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { openingBookPlugin } from "./scripts/opening-book";

export default defineConfig({
  plugins: [react(), openingBookPlugin()],
  server: {
    headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" },
    watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 } },
    proxy: {
      "/api": { target: "http://127.0.0.1:8026", changeOrigin: false },
      "/static": { target: "http://127.0.0.1:8026", changeOrigin: false },
    },
    allowedHosts: ["localhost", "127.0.0.1"],
  },
  preview: { headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } },
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/[\\/](@mui|@emotion)[\\/]/.test(id)) return "mui-vendor";
          if (/[\\/](react|react-dom|scheduler|react-router)[\\/]/.test(id)) return "react-vendor";
        },
      },
    },
  },
});
