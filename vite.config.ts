// @ts-nocheck
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }: { mode: string }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api/gemini": {
        target: "https://generativelanguage.googleapis.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gemini/, "/v1"),
      },
      "/api/ai-simulate": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/api/execute-code": {
        target: "https://emkc.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/execute-code/, "/api/v2/piston/execute"),
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      // @ts-expect-error: process is globally available in Node
      "@": path.resolve(process.cwd(), "./src"),
    },
  },
}));
