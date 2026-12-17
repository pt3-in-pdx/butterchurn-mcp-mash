import path from "path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const staticMasher = process.env.MASHER_STATIC === "1";

export default defineConfig({
  base: staticMasher ? "/butterchurn-mcp-mash/" : "/",
  build: staticMasher
    ? { rollupOptions: { input: path.resolve(__dirname, "masher.html") } }
    : undefined,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 10879,
    strictPort: true,
    host: "127.0.0.1",
    proxy: {
      "/api": { target: "http://127.0.0.1:10878", changeOrigin: true },
      "/health": { target: "http://127.0.0.1:10878", changeOrigin: true },
      "/mcp": { target: "http://127.0.0.1:10878", changeOrigin: true },
    },
  },
});
