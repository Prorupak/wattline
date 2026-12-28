import { defineConfig, devices } from "@playwright/test";
import { FAILURE_FLAG } from "./e2e-failure/flag";

const PORT = 3201;

export default defineConfig({
  testDir: "e2e-failure",
  // Kept apart, so this run does not clear the main run's traces.
  outputDir: "test-results/failure",
  forbidOnly: true,
  reporter: "list",
  // One flag file breaks the whole server, so the tests take turns.
  workers: 1,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `node scripts/serve-failing-build.mjs ${PORT}`,
    url: `http://localhost:${PORT}/account`,
    env: { WATTLINE_FAILURE_FLAG: FAILURE_FLAG },
    timeout: 300_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
