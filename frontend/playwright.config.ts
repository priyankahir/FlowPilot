import { defineConfig, devices } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Not the ports of `yarn dev`, which can keep running.
const WEB_URL = "http://localhost:3100";
const API_ORIGIN = "http://127.0.0.1:4100";
const NEXT = "node node_modules/next/dist/bin/next";

// The test processes inherit the values of the first one.
process.env.E2E_ADMIN_EMAIL ??= "admin@e2e.test";
process.env.E2E_ADMIN_PASSWORD ??= `E2e-${randomUUID()}1`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
    // The browser that is installed already. E2E_BROWSER=msedge takes Edge.
    channel: process.env.E2E_BROWSER ?? "chrome",
  },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["Pixel 7"], testMatch: "pages.spec.ts" },
  ],
  // Started without yarn: on Windows its extra processes would survive the tests.
  webServer: [
    {
      name: "api",
      command: "node --import tsx scripts/e2e-server.ts",
      cwd: "../backend",
      url: `${API_ORIGIN}/api/v1/health`,
      env: { PORT: "4100", FRONTEND_ORIGIN: WEB_URL },
      timeout: 120_000,
    },
    {
      name: "web",
      command: `${NEXT} build && ${NEXT} start --port 3100`,
      url: WEB_URL,
      env: { API_ORIGIN, SITE_URL: WEB_URL },
      timeout: 240_000,
    },
  ],
});
