import { randomBytes } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT || 3187);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("Invalid E2E_PORT");
const baseURL = "http://localhost:" + port;
const database = "neytra_e2e_" + randomBytes(8).toString("hex");

export default defineConfig({
  testDir: "./tests/e2e",
  metadata: { database },
  globalTeardown: "./tests/e2e/teardown.ts",
  fullyParallel: false,
  timeout: 180000,
  expect: { timeout: 45000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.PLAYWRIGHT_CHANNEL,
      },
    },
  ],
  webServer: {
    command: "npm run seed && next start -H 127.0.0.1 -p " + port,
    url: "http://127.0.0.1:" + port + "/api/v1/health",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      MONGODB_URI: "mongodb://127.0.0.1:27017/" + database,
      REDIS_KEY_PREFIX: database,
      REDIS_URL: process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      SESSION_SECRET: randomBytes(32).toString("hex"),
      NEXT_PUBLIC_APP_URL: baseURL,
      LOG_LEVEL: "error",
    },
  },
});
