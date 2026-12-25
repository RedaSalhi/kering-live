import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { fileURLToPath, URL } from "node:url"

// In development the Socket.IO + API server runs on 3001 (npm run dev starts both);
// in production `npm start` serves the built app and the sockets from one port.
// VITE_BASE: sub-path of the GitHub Pages site (e.g. /kering-live/), set by .github/workflows/deploy.yml.
export default defineConfig({
  base: process.env.VITE_BASE || "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    port: 5173,
    proxy: {
      "/socket.io": { target: "http://localhost:3001", ws: true },
      "/api": "http://localhost:3001",
    },
  },
  build: { chunkSizeWarningLimit: 1600 },
})
