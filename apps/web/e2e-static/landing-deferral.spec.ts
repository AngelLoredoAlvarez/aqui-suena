import { waitForHydration } from "@aqui-suena/web/e2e/support/e2e-session";
import { expect, type Page, test } from "@playwright/test";

// Landing deferred hydration in a real browser against the served static
// export: mobile executes no app chunk before the first gesture (or the 5 s
// fallback), desktop hydrates on DOMContentLoaded, and the first tap is
// replayed once hydration lands. The JSDOM counterpart stays in
// `app/landing-deferral.test.mjs`.

const CHUNK_REQUEST = /\/_next\/static\/chunks\/.*\.js$/u;
const THEME_STORAGE_KEY = "aqui-suena.theme";
const MOBILE_VIEWPORT = { width: 390, height: 844 };
const DESKTOP_VIEWPORT = { width: 1440, height: 900 };

function trackChunkRequests(page: Page): string[] {
  const requests: string[] = [];

  page.on("request", (request) => {
    const { pathname } = new URL(request.url());

    if (CHUNK_REQUEST.test(pathname)) {
      requests.push(pathname);
    }
  });

  return requests;
}

async function stubBackend(page: Page): Promise<void> {
  await page.route(/\/trpc\//u, (route) => route.fulfill({ json: { result: { data: null } } }));
  await page.route(/\/test-streams\//u, (route) =>
    route.fulfill({ status: 200, contentType: "audio/wav", body: Buffer.alloc(844, 128) }),
  );
}

async function isHydrated(page: Page): Promise<boolean> {
  return page.evaluate(() => window.__AQUI_SUENA_HYDRATED__ === true);
}

test.describe("mobile deferred hydration", () => {
  test.use({ viewport: MOBILE_VIEWPORT });

  test("loads no app chunk before the first gesture and hydrates on it", async ({ page }) => {
    const chunks = trackChunkRequests(page);

    await stubBackend(page);
    await page.goto("/", { waitUntil: "load" });
    // Well below the 5 s fallback: nothing may have loaded yet.
    await page.waitForTimeout(1500);

    expect(chunks).toEqual([]);
    expect(await isHydrated(page)).toBe(false);

    await page.mouse.click(MOBILE_VIEWPORT.width / 2, MOBILE_VIEWPORT.height / 2);

    await waitForHydration(page);
    expect(chunks.length).toBeGreaterThan(0);
  });

  test("hydrates on the timeout fallback without any gesture", async ({ page }) => {
    const chunks = trackChunkRequests(page);

    await stubBackend(page);
    await page.goto("/", { waitUntil: "load" });

    await page.waitForFunction(() => window.__AQUI_SUENA_HYDRATED__ === true, undefined, {
      timeout: 12_000,
    });

    expect(chunks.length).toBeGreaterThan(0);
  });

  test("replays the first tap once hydration lands", async ({ page }) => {
    const chunks = trackChunkRequests(page);

    await stubBackend(page);
    await page.goto("/", { waitUntil: "load" });
    await page.waitForTimeout(1000);

    expect(chunks).toEqual([]);
    expect(
      await page.evaluate((key) => window.localStorage.getItem(key), THEME_STORAGE_KEY),
    ).toBeNull();

    await page.getByTestId("landing-theme").click();

    await waitForHydration(page);
    await expect
      .poll(() => page.evaluate((key) => window.localStorage.getItem(key), THEME_STORAGE_KEY))
      .toBe("brasa");
  });
});

test.describe("desktop hydration", () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test("hydrates on DOMContentLoaded without a gesture", async ({ page }) => {
    const chunks = trackChunkRequests(page);

    await stubBackend(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await waitForHydration(page);

    expect(chunks.length).toBeGreaterThan(0);
  });
});
