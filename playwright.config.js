import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://localhost:4173",
    // Set CHROME_PATH to use an installed copy of Chrome.
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: "node tests/serve.js", port: 4173, reuseExistingServer: false },
});
