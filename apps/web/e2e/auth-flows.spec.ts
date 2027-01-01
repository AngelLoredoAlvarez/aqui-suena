import {
  e2eSession,
  seedAuthenticatedSession,
  waitForHydration,
} from "@aqui-suena/web/e2e/support/e2e-session";
import { expect, type Page, test } from "@playwright/test";

// Auth smoke tests: every Supabase call is answered by page.route, so the real
// screens run their submit, redirect and error paths without a backend.

const EMAIL = "owner@example.com";

// The fake Supabase origin is cross-origin to the app, so every mocked answer
// must carry the CORS headers the browser expects, including the preflight.
const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
};

async function routeAuth(
  page: Page,
  handlers: {
    readonly token?: () => unknown;
    readonly signup?: () => unknown;
    readonly recover?: () => unknown;
    readonly verify?: () => unknown;
  } = {},
): Promise<void> {
  await page.route("**/auth/v1/**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }

    const { pathname } = new URL(route.request().url());
    const headers = CORS_HEADERS;

    if (pathname === "/auth/v1/token") {
      await route.fulfill({ headers, json: handlers.token?.() ?? e2eSession() });
      return;
    }

    if (pathname === "/auth/v1/signup") {
      await route.fulfill({
        headers,
        json: handlers.signup?.() ?? { id: "e2e-user", email: EMAIL, aud: "authenticated" },
      });
      return;
    }

    if (pathname === "/auth/v1/recover") {
      await route.fulfill({ headers, json: handlers.recover?.() ?? {} });
      return;
    }

    if (pathname === "/auth/v1/verify") {
      await route.fulfill({ headers, json: handlers.verify?.() ?? e2eSession() });
      return;
    }

    await route.fulfill({ headers, json: {} });
  });
}

// The browser auth client loads lazily after hydration, so a submit that lands
// before it is ready ends in the generic error alert instead of a request.
// Retrying the submit keeps the smoke test independent of chunk timing.
async function submitUntil(page: Page, pattern: RegExp, submit: () => Promise<void>) {
  await expect(async () => {
    if (!pattern.test(page.url())) {
      await submit();
    }

    await expect(page).toHaveURL(pattern, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
}

test("signs in with a password and returns to the landing", async ({ page }) => {
  await routeAuth(page);

  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await waitForHydration(page);
  await page.getByTestId("login-email").fill(EMAIL);
  await page.getByTestId("login-password").fill("secreto123");

  await submitUntil(page, /\/$/u, () => page.getByTestId("auth-login-submit").click());

  await expect(page.getByTestId("landing-header").first()).toBeVisible();
});

test("submits registration and continues to the email verification step", async ({ page }) => {
  await routeAuth(page);

  await page.goto("/register", { waitUntil: "domcontentloaded" });
  await waitForHydration(page);
  await page.getByTestId("register-email").fill(EMAIL);
  await page.getByTestId("register-password").fill("secreto123");
  await page.getByTestId("register-confirmation").fill("secreto123");

  await submitUntil(
    page,
    new RegExp(`/verify-email\\?email=${encodeURIComponent(EMAIL)}$`, "u"),
    () => page.getByTestId("auth-register-submit").click(),
  );

  await expect(page.getByTestId("verify-email-screen")).toBeVisible();
});

test("sends an OAuth callback error back to sign in with the error alert", async ({ page }) => {
  await routeAuth(page);

  await page.goto("/auth/callback?error=access_denied", { waitUntil: "domcontentloaded" });

  await expect(page.getByTestId("login-screen")).toBeVisible();
  await expect(page.getByRole("alert").first()).toBeVisible();
});

test("returns an authenticated OAuth callback to the landing", async ({ page }) => {
  await seedAuthenticatedSession(page);
  await routeAuth(page);

  await page.goto("/auth/callback", { waitUntil: "domcontentloaded" });

  await expect(page).toHaveURL(/\/$/u);
  await expect(page.getByTestId("landing-header").first()).toBeVisible();
});

test("walks the password recovery flow through the code verification step", async ({ page }) => {
  await routeAuth(page);

  await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
  await waitForHydration(page);
  await page.getByTestId("forgot-email").fill(EMAIL);

  await submitUntil(
    page,
    new RegExp(`/recovery-sent\\?email=${encodeURIComponent(EMAIL)}$`, "u"),
    () => page.getByTestId("auth-forgot-submit").click(),
  );

  await page.getByTestId("recovery-sent-screen").getByRole("button").click();

  await expect(page).toHaveURL(
    new RegExp(`/reset-password\\?email=${encodeURIComponent(EMAIL)}$`, "u"),
  );
  await expect(page.getByTestId("verify-email-screen")).toBeVisible();

  await page.getByTestId("auth-otp-1").fill("123456");
  await page.getByTestId("auth-verify-submit").click();

  await expect(page.getByTestId("reset-screen")).toBeVisible();
});
