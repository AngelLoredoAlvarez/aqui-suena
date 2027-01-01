import { E2E_SUPABASE_ANON_KEY, E2E_SUPABASE_URL } from "@aqui-suena/web/e2e/support/e2e-session";
import { defineConfig } from "@playwright/test";

// Locale coverage via two projects differing only by context locale
// (es-ES vs en-US): exercises the real detectWebLocale path with no
// committed state files and no UI clicks. Only the specs that read the project
// locale run in both projects; the rest run once, with the Spanish locale.
// Playwright serves the production build (`next build` + `next start`) because
// production navigation is substantially faster than the dev server for this
// suite. localhost (not 127.0.0.1): Next 16 blocks cross-origin dev resources,
// so 127.0.0.1 serves SSR HTML without hydration/HMR and every interaction
// test fails. Port honors E2E_PORT so a run can reuse an already-running
// server (reuseExistingServer reuses when `url` answers); default is a
// dedicated 3100 to avoid clashing with a manual `pnpm dev` on 3000.
const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${E2E_PORT}`;

const LOCALE_SPECS = ["player.spec.ts", "menu.spec.ts"];

// A fake Supabase project lets the browser auth client exist so login,
// registration and the seeded owner session are exercised; page.route answers
// every `/auth/v1/*` call, so no request leaves the machine.
const webServerEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  ),
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? E2E_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? E2E_SUPABASE_ANON_KEY,
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: `pnpm build && pnpm exec next start --port ${E2E_PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: webServerEnv,
  },
  projects: [
    {
      name: "chromium-es",
      use: { locale: "es-ES" },
      testMatch: LOCALE_SPECS,
    },
    {
      name: "chromium-en",
      use: { locale: "en-US" },
      testMatch: LOCALE_SPECS,
    },
    {
      name: "chromium",
      use: { locale: "es-ES" },
      testIgnore: LOCALE_SPECS,
    },
  ],
});
