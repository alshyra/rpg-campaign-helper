import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import VueDevTools from "vite-plugin-vue-devtools";

export default defineConfig({
  server: {
    proxy: {
      // En dev, l'API Bun tourne séparément (DATA_DIR=./data bun run server/index.ts).
      "/api": {
        target: "http://localhost:3000",
        headers: { "x-authentik-username": "dev" },
      },
    },
  },
  plugins: [
    tailwindcss(),
    vue(),
    VueDevTools(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.svg"],
      // Pas de précache du shell ni de fallback de navigation : les navigations
      // doivent atteindre Traefik pour déclencher la redirection Authentik.
      // Seuls les assets sont précachés (voir ticket 008).
      workbox: {
        globPatterns: ["**/*.{js,css,svg,png,ico,woff,woff2,webmanifest}"],
        navigateFallback: null,
      },
      manifest: {
        name: "rpg-player-helper",
        short_name: "RPG Helper",
        description: "Compagnon de personnage JDR mobile-first en local.",
        theme_color: "#16100d",
        background_color: "#110c09",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/pwa-192.svg",
            sizes: "192x192",
            type: "image/svg+xml",
          },
          {
            src: "/pwa-512.svg",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
          {
            src: "/apple-touch-icon.svg",
            sizes: "180x180",
            type: "image/svg+xml",
          },
        ],
      },
    }),
  ],
});
