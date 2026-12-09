import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuration utilisée uniquement en développement (npm run dev).
// Dans le container, c'est nginx qui sert l'application (voir nginx.conf).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
});
