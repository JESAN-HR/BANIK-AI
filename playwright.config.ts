import { defineConfig } from "@playwright/test"
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173"
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 120000,
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    channel: "chrome",
    screenshot: "only-on-failure",
    viewport: { width: 1400, height: 940 },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "node scripts/serve.mjs", url: baseURL, reuseExistingServer: false, timeout: 15000 },
})
