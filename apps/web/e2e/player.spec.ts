import { expect, type Page, test } from "@playwright/test";

// Player e2e: landing renders the shared player shell; web channels are
// same-origin /test-streams/*.m4a assets played directly (the /api/stream
// proxy only wraps remote hosts). Media is stubbed at the network edge (route
// fulfill with a minimal WAV, route abort for a failed mirror) so assertions
// are deterministic headless and never depend on the committed audio files;
// UI assertions use roles/text only, never CSS or component internals.

type Locale = "es" | "en";

// Dev channels carry the same asset twice: the primary without a query and
// a mirror marked with this query (see TEST_CHANNELS in @aqui-suena/ui).
const MIRROR_QUERY = "mirror=1";
const STREAM_ROUTE = /\/test-streams\//;

const COPY: Record<
  Locale,
  { playing: string; paused: string; pause: string; resume: string; tap: string }
> = {
  es: {
    playing: "Reproduciendo",
    paused: "En pausa",
    pause: "Pausar",
    resume: "Reanudar",
    tap: "Toca para activar el sonido",
  },
  en: {
    playing: "Playing",
    paused: "Paused",
    pause: "Pause",
    resume: "Resume",
    tap: "Tap to enable sound",
  },
};

function localeOf(testName: string): Locale {
  return testName.includes("chromium-en") ? "en" : "es";
}

// Minimal valid WAV (8 kHz mono 8-bit silence): enough for the media element
// to resolve play() without real stream bytes.
function makeWavBytes(): Buffer {
  const samples = 800;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(8000, 24);
  header.writeUInt32LE(8000, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write("data", 36);
  header.writeUInt32LE(samples, 40);
  return Buffer.concat([header, Buffer.alloc(samples, 128)]);
}

const WAV = makeWavBytes();

const SEARCH_RESULT = {
  id: "search-casa",
  name: "Casa Rosa",
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  delivery: true,
  plan: "commerce",
  isOpen: true,
  opensAt: "9:00 AM",
  phone: null,
  address: null,
  logoUrl: null,
  match: "name",
  product: null,
};

// Fail on any console error or uncaught page error. Call before goto,
// assert at the end of each test.
function trackConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(String(error));
  });
  return errors;
}

async function fulfillStreamWithWav(page: Page): Promise<void> {
  await page.route(STREAM_ROUTE, async (route) => {
    await route.fulfill({ body: WAV, contentType: "audio/wav" });
  });
}

async function trackPlayCalls(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const original = window.HTMLMediaElement.prototype.play;
    const state = window as unknown as { __playCalls?: number };
    state.__playCalls = 0;
    window.HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      state.__playCalls = (state.__playCalls ?? 0) + 1;
      return original.call(this);
    };
  });
}

async function playCalls(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __playCalls?: number }).__playCalls ?? 0);
}

async function settlePlayback(page: Page, copy: { playing: string; tap: string }): Promise<void> {
  await expect(
    page.getByText(copy.playing).or(page.getByRole("button", { name: copy.tap })),
  ).toBeVisible();

  const tap = page.getByRole("button", { name: copy.tap });

  if (await tap.isVisible()) {
    await tap.click();
  }

  await expect(page.getByText(copy.playing)).toBeVisible();
}

// The landing shell fetches ads and listener status through tRPC on mount.
// There is no API server in e2e, so those requests proxy to a dead origin and
// log a 500 — the UI degrades gracefully, but trackConsole fails on any console
// error. Stub both with valid shapes so every test is deterministic and
// self-contained, exactly like the stream stub.
async function fulfillTrpc(page: Page): Promise<void> {
  await page.route(/\/trpc\//, async (route) => {
    const url = route.request().url();
    const isListenerStatus = url.includes("listener.getStatus");
    const isBusinessSearch = url.includes("search.businesses");

    let data: unknown = [];

    if (isListenerStatus) {
      data = {
        station: { id: "test-station", name: "Test Station" },
        activeUrl: "https://example.com/stream.mp3",
        listeners: 0,
      };
    } else if (isBusinessSearch) {
      data = [SEARCH_RESULT];
    }

    await route.fulfill({ json: { result: { data } } });
  });
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test("landing renders the shared shell", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "Aquí Suena" })).toBeVisible();
  await expect(page.getByTestId("landing-language")).toBeVisible();
  await expect(page.getByLabel("Anuncios").or(page.getByLabel("Advertisements"))).toBeVisible();
  await expect(page.getByTestId("player-dock")).toBeVisible();
});

test("autoplay reaches playing, or blocked tap resumes to playing", async ({ page }, testInfo) => {
  const copy = COPY[localeOf(testInfo.project.name)];
  const errors = trackConsole(page);
  await fulfillStreamWithWav(page);

  await page.goto("/", { waitUntil: "domcontentloaded" });

  // Autoplay policy decides the first paint: playing when allowed, the
  // one-tap resume when blocked. Both are valid; the tap must lead to playing.
  await expect(
    page.getByText(copy.playing).or(page.getByRole("button", { name: copy.tap })),
  ).toBeVisible();
  const tap = page.getByRole("button", { name: copy.tap });
  if (await tap.isVisible()) {
    await tap.click();
  }
  await expect(page.getByText(copy.playing)).toBeVisible();

  expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
});

test("blocked autoplay resumes with one tap", async ({ page }, testInfo) => {
  const copy = COPY[localeOf(testInfo.project.name)];
  const errors = trackConsole(page);
  await fulfillStreamWithWav(page);
  // Deterministic block: every play() rejects with NotAllowedError until
  // the test flips the flag, so StrictMode remounts cannot slip into
  // playing before the tap assertion. The resume tap plays for real (WAV).
  await page.addInitScript(() => {
    const original = window.HTMLMediaElement.prototype.play;
    window.HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (!(window as unknown as { __unblockPlayback?: boolean }).__unblockPlayback) {
        return Promise.reject(new DOMException("Autoplay blocked", "NotAllowedError"));
      }
      return original.call(this);
    };
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });

  const tap = page.getByRole("button", { name: copy.tap });
  await expect(tap).toBeVisible();
  await expect(page.getByText(copy.playing)).toBeHidden();
  await page.evaluate(() => {
    (window as unknown as { __unblockPlayback?: boolean }).__unblockPlayback = true;
  });
  await tap.click();
  await expect(page.getByText(copy.playing)).toBeVisible();

  expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
});

test("a failed primary stream falls back to its mirror and keeps playing", async ({
  page,
}, testInfo) => {
  const copy = COPY[localeOf(testInfo.project.name)];
  const errors = trackConsole(page);
  const requested: string[] = [];

  // Abort the primary so usePlayer's fallback chain is forced, and serve the
  // mirror so playback settles. Both URLs must be requested, in that order:
  // the log proves the failure happened before the fallback, not after.
  await page.route(STREAM_ROUTE, async (route) => {
    const url = route.request().url();
    requested.push(url);

    if (url.includes(MIRROR_QUERY)) {
      await route.fulfill({ body: WAV, contentType: "audio/wav" });
      return;
    }

    await route.abort();
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.getByText(copy.playing)).toBeVisible({ timeout: 20_000 });

  expect(
    requested.some((url) => url.endsWith("/test-streams/aqui-suena-pop.m4a")),
    "primary stream requested",
  ).toBe(true);
  expect(
    requested.some((url) => url.includes(MIRROR_QUERY)),
    "mirror stream requested",
  ).toBe(true);
  expect(
    requested.findIndex((url) => url.includes(MIRROR_QUERY)),
    "mirror requested after the primary failed",
  ).toBeGreaterThan(requested.findIndex((url) => url.endsWith("/test-streams/aqui-suena-pop.m4a")));

  // The aborted primary surfaces one Chromium network-layer report
  // ("Failed to load resource: net::ERR_FAILED") without a URL; it is the
  // test-injected failure, not app logging, so only that exact message is
  // allowlisted — everything else still fails.
  const streamNoise = errors.filter(
    (message) => message !== "Failed to load resource: net::ERR_FAILED",
  );
  expect(streamNoise, `console errors: ${streamNoise.join("\n")}`).toEqual([]);
});

test("pause and resume flip the player status", async ({ page }, testInfo) => {
  const copy = COPY[localeOf(testInfo.project.name)];
  const errors = trackConsole(page);
  await fulfillStreamWithWav(page);

  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.getByText(copy.playing)).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: copy.pause }).click();
  await expect(page.getByText(copy.paused)).toBeVisible();
  await page.getByRole("button", { name: copy.resume }).click();
  await expect(page.getByText(copy.playing)).toBeVisible();

  expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
});

test("moving the player does not restart playback", async ({ page }, testInfo) => {
  const locale = localeOf(testInfo.project.name);
  const errors = trackConsole(page);

  await fulfillStreamWithWav(page);

  await page.addInitScript(() => {
    const original = window.HTMLMediaElement.prototype.play;
    const state = window as unknown as { __playCalls?: number };
    state.__playCalls = 0;
    window.HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      state.__playCalls = (state.__playCalls ?? 0) + 1;
      return original.call(this);
    };
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });

  const tap = page.getByRole("button", { name: COPY[locale].tap });

  if (await tap.isVisible()) {
    await tap.click();
  }

  await expect(page.getByText(COPY[locale].playing)).toBeVisible();

  const before = await page.evaluate(
    () => (window as unknown as { __playCalls?: number }).__playCalls ?? 0,
  );

  const moveLabel = locale === "es" ? "Mover reproductor arriba o abajo" : "Move player up or down";

  await page.getByRole("button", { name: moveLabel }).click();

  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );

  const after = await page.evaluate(
    () => (window as unknown as { __playCalls?: number }).__playCalls ?? 0,
  );

  expect(after, "moving the dock must not start a second playback").toBe(before);
  expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
});

test("locale switcher flips es/en copy and persists across reload", async ({ page }, testInfo) => {
  const errors = trackConsole(page);
  await fulfillStreamWithWav(page);
  const start = localeOf(testInfo.project.name);
  const next: Locale = start === "es" ? "en" : "es";

  await page.goto("/", { waitUntil: "domcontentloaded" });

  // Starting locale copy is on screen (playing text proves the player, not
  // just the shell, renders in that locale).
  await expect(page.getByText(COPY[start].playing)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("landing-language")).toHaveText(start === "es" ? "ES" : "EN");

  await page.getByTestId("landing-language").click();
  await page.getByTestId(`landing-language-${next}`).click();
  await expect(page.getByTestId("landing-language")).toHaveText(next === "es" ? "ES" : "EN");
  await expect(page.getByText(COPY[next].playing)).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("landing-language")).toHaveText(next === "es" ? "ES" : "EN");
  await settlePlayback(page, COPY[next]);

  expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
});

// Wide desktop regression (design sections 09 and 11): from the md
// breakpoint up the player is a dock bar spanning the 1440 canvas, and the
// station selector is a compact popover anchored to its right edge instead
// of a full-bleed sheet.
test.describe("wide desktop composition", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("dock spans the canvas and the station selector stays compact", async ({ page }) => {
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });

    const dock = page.getByTestId("player-dock");
    await expect(dock).toBeVisible({ timeout: 20_000 });

    // The dock re-renders when playback settles from loading to playing, so
    // poll the box instead of sampling it once.
    await expect
      .poll(async () => (await dock.boundingBox())?.width ?? 0, {
        message: "dock spans the 1440 canvas minus the 24px margins",
      })
      .toBeGreaterThanOrEqual(1390);

    // Opening the popover must not reflow the page: it floats above the dock.
    const ads = page.getByTestId("ads-carousel").or(page.getByTestId("ads-carousel-placeholder"));
    const adsBefore = await ads.boundingBox();

    await page.getByTestId("station-name").click();

    const sheet = page.getByTestId("station-sheet");
    await expect(sheet).toBeVisible();

    await expect
      .poll(async () => (await sheet.boundingBox())?.width ?? 0, {
        message: "station selector stays a compact popover",
      })
      .toBeLessThanOrEqual(480);

    const sheetBox = await sheet.boundingBox();
    expect(
      (sheetBox?.x ?? 0) + (sheetBox?.width ?? 0),
      "popover right edge stays on canvas",
    ).toBeLessThanOrEqual(1440);

    const adsAfter = await ads.boundingBox();
    expect(adsAfter?.y, "opening the popover leaves the content in place").toBe(adsBefore?.y);

    await page.mouse.click(20, 200);
    await expect(sheet).toBeHidden();

    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });
});

async function fulfillAdsWithFlyer(page: Page): Promise<void> {
  await page.route(/\/trpc\/ads\.carousel/, async (route) => {
    await route.fulfill({
      json: {
        result: {
          data: [
            {
              id: "e2e-flyer",
              imageUrl: "/icon.png",
              alt: "Ad flyer",
              name: "Casa Rosa",
              category: "food",
              delivery: true,
              plan: "commerce",
              opensAt: "9:00 AM",
              isOpen: true,
            },
          ],
        },
      },
    });
  });
}

test.describe("flyer pinch zoom", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("pinches to zoom the flyer in the mobile web viewer", async ({ page }) => {
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);
    await fulfillAdsWithFlyer(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("ads-carousel-open-flyer").click();
    await expect(page.getByTestId("flyer-lightbox")).toBeVisible();

    const content = page.getByTestId("zoomable-image-content");
    await expect(content).toHaveAttribute("data-scale", "1");

    const client = await page.context().newCDPSession(page);
    await client.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { id: 1, x: 120, y: 400 },
        { id: 2, x: 270, y: 400 },
      ],
    });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { id: 1, x: 70, y: 400 },
        { id: 2, x: 320, y: 400 },
      ],
    });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    await expect
      .poll(async () => Number(await content.getAttribute("data-scale")))
      .toBeGreaterThan(1);
    await expect(page.getByTestId("flyer-lightbox")).toBeVisible();
    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });
});

test.describe("mobile search route", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("search pill opens /search and keeps playback", async ({ page }, testInfo) => {
    const copy = COPY[localeOf(testInfo.project.name)];
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);
    await trackPlayCalls(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await settlePlayback(page, copy);

    const playsBefore = await playCalls(page);

    await page.getByTestId("landing-search").click();
    await page.waitForURL("**/search");
    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await expect(page.getByTestId("mobile-search-category-food")).toBeVisible();

    await page.getByTestId("sidebar-search-input").fill("casa");
    await expect(page.getByTestId("business-card-search-casa")).toBeVisible();

    await expect(page.getByTestId("player-dock")).toBeVisible();
    await page.getByTestId("landing-back").click();
    await page.waitForURL((url) => url.pathname === "/");
    await expect(page.getByTestId("mobile-search")).toBeHidden();
    await expect(page.getByTestId("player-dock")).toBeVisible();

    expect(await playCalls(page), "searching must not restart playback").toBe(playsBefore);
    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });

  test("browser back from /search keeps playback", async ({ page }, testInfo) => {
    const copy = COPY[localeOf(testInfo.project.name)];
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);
    await trackPlayCalls(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await settlePlayback(page, copy);
    const playsBefore = await playCalls(page);

    await page.getByTestId("landing-search").click();
    await page.waitForURL("**/search");
    await expect(page.getByTestId("mobile-search")).toBeVisible();

    await page.goBack();
    await page.waitForURL((url) => url.pathname === "/");

    await expect(page.getByTestId("player-dock")).toBeVisible();
    await expect(page.getByText(copy.playing)).toBeVisible();
    expect(await playCalls(page), "browser back must not restart playback").toBe(playsBefore);
    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });

  test("a direct /search load mounts the persistent dock and player controls", async ({
    page,
  }, testInfo) => {
    const copy = COPY[localeOf(testInfo.project.name)];
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);

    await page.goto("/search", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await expect(page.getByTestId("mobile-search-category-food")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("landing-back")).toBeVisible();
    await expect(page.getByTestId("mobile-search-back")).toHaveCount(0);
    await expect(page.getByTestId("player-dock")).toBeVisible();
    await settlePlayback(page, copy);

    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });

  test("opening /report from the menu keeps playback", async ({ page }, testInfo) => {
    const copy = COPY[localeOf(testInfo.project.name)];
    const errors = trackConsole(page);
    await fulfillStreamWithWav(page);
    await trackPlayCalls(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await settlePlayback(page, copy);
    const playsBefore = await playCalls(page);

    await page.getByTestId("landing-menu").click();
    await expect(page).toHaveURL(/\/menu$/);
    await page.getByTestId("menu-report").click();
    await page.waitForURL("**/report");

    await expect(page.getByTestId("report-content")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("player-dock")).toBeVisible();
    await expect(page.getByText(copy.playing)).toBeVisible();
    expect(await playCalls(page), "opening the report must not restart playback").toBe(playsBefore);
    expect(errors, `console errors: ${errors.join("\n")}`).toEqual([]);
  });
});
