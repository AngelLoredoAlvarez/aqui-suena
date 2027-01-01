import type { Page } from "@playwright/test";

// The e2e build bakes a fake Supabase project (see playwright.config.ts) so the
// browser auth client exists; every `/auth/v1/*` request is intercepted with
// page.route and never leaves the machine. The session below is stored in the
// same localStorage slot @supabase/supabase-js reads on boot, which is how the
// owner registration spec starts authenticated without a real login.
export const E2E_SUPABASE_URL = "https://e2e.supabase.test";
export const E2E_SUPABASE_ANON_KEY = "e2e-anon-key";

declare global {
  interface Window {
    __AQUI_SUENA_HYDRATED__?: boolean;
  }
}

export function supabaseSessionStorageKey(url: string): string {
  const host = new URL(url).hostname;
  const projectRef = host.split(".")[0] ?? host;

  return `sb-${projectRef}-auth-token`;
}

export function e2eSession(overrides: { readonly email?: string } = {}) {
  const now = Math.floor(Date.now() / 1000);

  return {
    access_token: "e2e-access-token",
    refresh_token: "e2e-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    user: {
      id: "e2e-user",
      aud: "authenticated",
      role: "authenticated",
      email: overrides.email ?? "owner@example.com",
      email_confirmed_at: "2026-01-01T00:00:00.000Z",
      phone: "",
      confirmed_at: "2026-01-01T00:00:00.000Z",
      last_sign_in_at: "2026-01-01T00:00:00.000Z",
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      identities: [],
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      is_anonymous: false,
    },
  };
}

export async function seedAuthenticatedSession(page: Page): Promise<void> {
  const key = supabaseSessionStorageKey(E2E_SUPABASE_URL);
  const value = e2eSession();

  await page.addInitScript(
    (entry) => {
      window.localStorage.setItem(entry.key, JSON.stringify(entry.value));
    },
    { key, value },
  );
}

export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__AQUI_SUENA_HYDRATED__ === true);
}
