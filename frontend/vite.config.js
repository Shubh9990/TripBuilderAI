import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development the React app runs on http://localhost:5173 and forwards
// every /api and /health request to the FastAPI backend. The browser only
// ever talks to one origin, so the session cookie set by FastAPI just works.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backend = env.BACKEND_URL || "http://127.0.0.1:8000";

  return {
    plugins: [react()],
    build: {
      // pdfmake + its fonts are a lazily loaded ~1.7 MB chunk (PDF export only)
      chunkSizeWarningLimit: 1000,
    },
    server: {
      port: 5173,
      proxy: {
        "/api": { target: backend, changeOrigin: true },
        "/health": { target: backend, changeOrigin: true },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        "/api": { target: backend, changeOrigin: true },
        "/health": { target: backend, changeOrigin: true },
      },
    },
  };
});
