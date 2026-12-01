import { defineConfig, devices } from "@playwright/test";

// Its own port, so a dev server on 3000 is never tested by accident.
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// E2E tests (NFR-09) run against the production build: `npm run build` first,
// or `npm run gate`, which builds before it runs them.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    // The demo mode from PROJECT-SPEC.md §8: no network, no dependence on the current weather.
    env: { WEATHER_PROVIDER: "mock" },
  },
});
