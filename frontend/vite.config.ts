import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" },
    watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 } },
    proxy: {
      "/api": { target: "http://127.0.0.1:8026", changeOrigin: false },
      "/admin": { target: "http://127.0.0.1:8026", changeOrigin: false },
      "/static": { target: "http://127.0.0.1:8026", changeOrigin: false },
    },
    allowedHosts: ["localhost", "127.0.0.1"],
  },
  preview: { headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } },
  build: { chunkSizeWarningLimit: 650 },
});
