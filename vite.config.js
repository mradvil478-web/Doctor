import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: true,
    // Un module de développement resté en cache (navigateur ou proxy de
    // prévisualisation) donne des erreurs d'export obsolètes après une
    // modification : on interdit toute mise en cache des fichiers servis.
    headers: { "Cache-Control": "no-store" },
  },
  preview: { host: "0.0.0.0", port: 4173, allowedHosts: true },
  // Le référentiel des médicaments est chargé à la demande : il sort dans son
  // propre chunk (~4,9 Mo) et ne bloque pas le premier rendu. Le seuil laisse
  // donc passer ce chunk attendu, tout en alertant au-delà de 5 Mo.
  build: { chunkSizeWarningLimit: 5000 },
});
