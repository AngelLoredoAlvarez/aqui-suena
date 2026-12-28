import { expect, type Page, test } from "@playwright/test";

const ADS = [
  {
    id: "biz-casa",
    imageUrl: "/icon.png",
    alt: "Ad Casa Rosa",
    name: "Casa Rosa",
    category: "food",
    delivery: true,
    plan: "commerce",
    opensAt: "9:00 AM",
    isOpen: true,
    phone: null,
    address: null,
  },
];

async function fulfillTrpc(page: Page): Promise<void> {
  await page.route(/\/trpc\//, async (route) => {
    const url = route.request().url();

    let data: unknown = [];

    if (url.includes("listener.getStatus")) {
      data = {
        station: { id: "test-station", name: "Test Station" },
        activeUrl: "https://example.com/stream.mp3",
        listeners: 0,
      };
    } else if (url.includes("support.status")) {
      data = { enabled: true };
    } else if (url.includes("ads.carousel")) {
      data = ADS;
    } else if (url.includes("search.businesses")) {
      data = [];
    }

    await route.fulfill({ json: { result: { data } } });
  });
}

type ChromeSpacing = {
  headerBottom: number;
  dockTop: number;
  dockBottom: number;
  contentTop: number;
  contentBottom: number;
  viewportHeight: number;
};

async function measure(page: Page, contentTestID: string): Promise<ChromeSpacing> {
  return page.evaluate((id) => {
    const rect = (element: Element | null): DOMRect | null =>
      element === null ? null : element.getBoundingClientRect();

    const header = rect(document.querySelector('[data-testid="landing-header"]'));
    const dock = rect(document.querySelector('[data-testid="player-dock"]'));
    const content = rect(document.querySelector(`[data-testid="${id}"]`));

    if (header === null || dock === null || content === null) {
      throw new Error("Shared chrome element not found");
    }

    return {
      headerBottom: header.bottom,
      dockTop: dock.top,
      dockBottom: dock.bottom,
      contentTop: content.top,
      contentBottom: content.bottom,
      viewportHeight: window.innerHeight,
    };
  }, contentTestID);
}

async function moveDockTop(page: Page): Promise<void> {
  await page
    .getByRole("button", { name: /Mover reproductor arriba o abajo|Move player up or down/ })
    .click();
}

async function expectHeaderAndDock(page: Page): Promise<void> {
  await expect(page.getByTestId("landing-header")).toBeVisible();
  await expect(page.getByTestId("landing-theme")).toBeVisible();
  await expect(page.getByTestId("player-dock")).toBeVisible();
  await expect(page.getByTestId("mobile-search-back")).toHaveCount(0);
}

async function expectDockTopSpacing(
  page: Page,
  contentTestID: string,
  bottomGap: number,
): Promise<void> {
  await expect
    .poll(async () => {
      const spacing = await measure(page, contentTestID);

      return spacing.dockTop - spacing.headerBottom;
    })
    .toBe(12);

  const spacing = await measure(page, contentTestID);

  expect(spacing.contentTop - spacing.dockBottom).toBe(12);
  expect(spacing.viewportHeight - spacing.contentBottom).toBe(bottomGap);
}

async function expectDockBottomSpacing(
  page: Page,
  contentTestID: string,
  bottomGap: number,
): Promise<void> {
  const spacing = await measure(page, contentTestID);

  expect(spacing.contentTop - spacing.headerBottom).toBe(8);
  expect(spacing.dockTop - spacing.contentBottom).toBe(12);
  expect(spacing.viewportHeight - spacing.dockBottom).toBe(bottomGap);
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, bottomGap: 16 },
  { name: "tablet", width: 1024, height: 768, bottomGap: 16 },
  { name: "desktop", width: 1440, height: 900, bottomGap: 12 },
] as const;

for (const viewport of VIEWPORTS) {
  test.describe(`shared header and dock on search and report (${viewport.name})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("renders the shared header and dock with bottom spacing", async ({ page }) => {
      await page.goto("/search", { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("mobile-search")).toBeVisible();
      await expect(page.getByTestId("mobile-search-content")).toBeVisible();
      await expectHeaderAndDock(page);
      await expectDockBottomSpacing(page, "mobile-search-content", viewport.bottomGap);

      await page.goto("/report?targetType=business&targetId=biz-1", {
        waitUntil: "domcontentloaded",
      });
      await expect(page.getByTestId("report-content")).toBeVisible();
      await expectHeaderAndDock(page);
      await expectDockBottomSpacing(page, "report-content", viewport.bottomGap);
    });

    test("keeps a single 12 px gap around the dock when moved above", async ({ page }) => {
      await page.goto("/search", { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("mobile-search-content")).toBeVisible();
      await expectHeaderAndDock(page);
      await moveDockTop(page);
      await expectDockTopSpacing(page, "mobile-search-content", viewport.bottomGap);

      await page.goto("/report?targetType=business&targetId=biz-1", {
        waitUntil: "domcontentloaded",
      });
      await expect(page.getByTestId("report-content")).toBeVisible();
      await expectHeaderAndDock(page);
      await moveDockTop(page);
      await expectDockTopSpacing(page, "report-content", viewport.bottomGap);
    });
  });
}
