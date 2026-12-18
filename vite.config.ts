import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/ChatwithAI/",
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true
  }
});
