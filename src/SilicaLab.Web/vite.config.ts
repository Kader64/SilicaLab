import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Production: ASP.NET serves the built SPA from its wwwroot (UseStaticFiles + MapFallbackToFile)
    outDir: "../SilicaLab.Api/wwwroot",
    emptyOutDir: true, // required because outDir is outside the Vite root
  },
  server: {
    port: 5173,
    proxy: {
      // ASP.NET Core backend (dev)
      "/api": {
        target: "https://localhost:7051",
        changeOrigin: true,
        secure: false, // for dev only
      },
    },
  },
});
