import { defineConfig } from "@playwright/test";

// The landing deferred hydration only exists in the static export
// (`STATIC_EXPORT=1` + `defer-landing-hydration.mjs`). The main Playwright
// config serves `next start`, which never applies that transform, so this
// config builds the static export and serves `apps/web/out` with gzip and the
// `apps/web/public/_headers` cache rules.
const STATIC_PORT = Number(process.env.E2E_STATIC_PORT ?? 4173);
const baseURL = `http://localhost:${STATIC_PORT}`;

const STATIC_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://aqui-suena-api-staging.17labs.workers.dev";

const webServerEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  ),
  STATIC_EXPORT: "1",
  NEXT_PUBLIC_API_BASE_URL: STATIC_API_BASE_URL,
};

export default defineConfig({
  testDir: "./e2e-static",
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: `pnpm build && node ../../scripts/serve-static-export.mjs --port ${STATIC_PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: webServerEnv,
  },
  projects: [{ name: "chromium-static" }],
});
