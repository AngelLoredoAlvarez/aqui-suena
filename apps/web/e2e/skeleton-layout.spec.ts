import { expect, type Page, test } from "@playwright/test";

async function holdTrpc(page: Page): Promise<void> {
  await page.route(/\/trpc\//, async () => {
    await new Promise(() => {});
  });
}

test.describe("skeleton layout", () => {
  test.beforeEach(async ({ page }) => {
    await holdTrpc(page);
  });

  test("keeps the wide business detail skeleton inside its card on a short desktop viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 707 });
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    const card = page.getByTestId("business-detail-skeleton-card");
    await expect(card).toBeVisible({ timeout: 15000 });
    await expect
      .poll(async () => (await card.boundingBox())?.width ?? 0, { timeout: 15000 })
      .toBeGreaterThan(400);

    const metrics = await card.evaluate((element) => {
      const cardRect = element.getBoundingClientRect();
      const skeletons = Array.from(element.querySelectorAll('[data-testid="skeleton"]')).map(
        (skeleton) => skeleton.getBoundingClientRect(),
      );

      return {
        cardBottom: cardRect.bottom,
        cardRight: cardRect.right,
        skeletonBottom: Math.max(...skeletons.map((rect) => rect.bottom)),
        skeletonRight: Math.max(...skeletons.map((rect) => rect.right)),
      };
    });

    expect(metrics.skeletonBottom).toBeLessThanOrEqual(metrics.cardBottom + 1);
    expect(metrics.skeletonRight).toBeLessThanOrEqual(metrics.cardRight + 1);
  });

  test("fits the product list skeleton rows inside the card on a short phone viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/business/products?id=biz-casa", { waitUntil: "domcontentloaded" });

    const card = page.getByTestId("business-products-skeleton-card");
    await expect(card).toBeVisible();

    const metrics = await card.evaluate((element) => {
      const cardRect = element.getBoundingClientRect();
      const skeletons = Array.from(element.querySelectorAll('[data-testid="skeleton"]')).map(
        (skeleton) => skeleton.getBoundingClientRect(),
      );

      return {
        cardBottom: cardRect.bottom,
        cardRight: cardRect.right,
        skeletonBottom: Math.max(...skeletons.map((rect) => rect.bottom)),
        skeletonRight: Math.max(...skeletons.map((rect) => rect.right)),
      };
    });

    expect(metrics.skeletonBottom).toBeLessThanOrEqual(metrics.cardBottom + 1);
    expect(metrics.skeletonRight).toBeLessThanOrEqual(metrics.cardRight + 1);
  });

  test("fits the landing sidebar skeleton cards inside the list on a short tablet viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 600 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("landing-list-skeletons")).toBeVisible();

    const metrics = await page.evaluate(() => {
      const scrollArea = document.querySelector('[data-testid="landing-sidebar-scroll-area"]');
      const list = document.querySelector('[data-testid="landing-list-skeletons"]');

      if (scrollArea === null || list === null) {
        return null;
      }

      const areaRect = scrollArea.getBoundingClientRect();
      const cards = Array.from(list.children).map((card) => card.getBoundingClientRect());

      return {
        count: cards.length,
        areaBottom: areaRect.bottom,
        lastBottom: cards.length > 0 ? Math.max(...cards.map((rect) => rect.bottom)) : 0,
      };
    });

    expect(metrics).not.toBeNull();

    if (metrics === null) {
      return;
    }

    expect(metrics.count).toBeGreaterThan(0);
    expect(metrics.lastBottom).toBeLessThanOrEqual(metrics.areaBottom + 1);
  });
});
