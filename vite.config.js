import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "build", assetsInlineLimit: 0 },
  test: { environment: "jsdom", globals: true, include: ["src/**/*.test.{js,jsx}"], setupFiles: "./src/setupTests.js" },
});
