import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  worker: {
    // The Pyodide worker is an ES module worker (it uses dynamic import()).
    format: "es",
  },
  optimizeDeps: {
    // `pyodide` is only imported for its TypeScript types; the runtime is
    // loaded from a CDN inside the worker, so we keep it out of the dep bundle.
    exclude: ["pyodide"],
  },
  server: {
    headers: {
      // Pyodide benefits from cross-origin isolation (enables threads / SharedArrayBuffer).
      // These are safe defaults for local dev.
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
  },
});
