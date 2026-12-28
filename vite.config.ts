import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      workbox: {
        skipWaiting: false,
        clientsClaim: false,
        globPatterns: ["**/*.{html,js,css,woff2,webp,png}"],
        maximumFileSizeToCacheInBytes: 6000000,
      },
      manifest: {
        name: "Operación Bellota",
        short_name: "Bellota",
        orientation: "landscape",
        theme_color: "#16162a",
        background_color: "#16162a",
        icons: [192, 512].map((n) => ({
          src: "/icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
