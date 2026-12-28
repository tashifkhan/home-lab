import { defineConfig } from "vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart({ spa: { enabled: true } }),
    viteReact({ compiler: true }),
  ],
  server: {
    allowedHosts: [".ts.net"],
    proxy: {
      "/api": { target: process.env.API_ORIGIN || "http://127.0.0.1:4200", changeOrigin: true },
      "/login": { target: process.env.API_ORIGIN || "http://127.0.0.1:4200", changeOrigin: true },
      "/logout": { target: process.env.API_ORIGIN || "http://127.0.0.1:4200", changeOrigin: true },
    },
  },
})
