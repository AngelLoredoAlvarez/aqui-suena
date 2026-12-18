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

  test("mirrors the real flyer layout in the carousel skeleton on a phone viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const card = page.getByTestId("ads-carousel-loading");
    await expect(card).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("landing-root")).toBeVisible();

    const metrics = await card.evaluate((element) => {
      const flyer = element.children[0];
      const details = element.children[1];

      if (flyer === undefined || details === undefined) {
        return null;
      }

      const rect = (node: Element) => {
        const box = node.getBoundingClientRect();

        return {
          x: box.x,
          y: box.y,
          right: box.right,
          bottom: box.bottom,
          width: box.width,
          height: box.height,
        };
      };

      const cardRect = rect(element);
      const flyerRect = rect(flyer);
      const detailsRect = rect(details);
      const flyerSkeleton = flyer.querySelector('[data-testid="skeleton"]');
      const skeletons = Array.from(element.querySelectorAll('[data-testid="skeleton"]')).map(rect);
      const detailsStyle = getComputedStyle(details);

      return {
        card: cardRect,
        flyer: flyerRect,
        details: detailsRect,
        flyerSkeleton: flyerSkeleton === null ? null : rect(flyerSkeleton),
        detailsPaddingLeft: Number.parseFloat(detailsStyle.paddingLeft),
        detailsPaddingBottom: Number.parseFloat(detailsStyle.paddingBottom),
        skeletons,
      };
    });

    expect(metrics).not.toBeNull();
    if (metrics === null) {
      return;
    }

    expect(metrics.card.height).toBeGreaterThan(0);
    expect(metrics.flyer.height).toBeGreaterThan(metrics.details.height);
    expect(metrics.detailsPaddingLeft).toBe(16);
    expect(metrics.detailsPaddingBottom).toBe(16);

    expect(metrics.flyerSkeleton).not.toBeNull();
    if (metrics.flyerSkeleton === null) {
      return;
    }

    expect(metrics.flyerSkeleton.x).toBeCloseTo(metrics.flyer.x, 0);
    expect(metrics.flyerSkeleton.y).toBeCloseTo(metrics.flyer.y, 0);
    expect(metrics.flyerSkeleton.width).toBeCloseTo(metrics.flyer.width, 0);
    expect(metrics.flyerSkeleton.height).toBeCloseTo(metrics.flyer.height, 0);

    for (const skeleton of metrics.skeletons) {
      expect(skeleton.x).toBeGreaterThanOrEqual(metrics.card.x);
      expect(skeleton.right).toBeLessThanOrEqual(metrics.card.right + 0.5);
      expect(skeleton.bottom).toBeLessThanOrEqual(metrics.card.bottom + 0.5);
    }

    for (const skeleton of metrics.skeletons.slice(1)) {
      expect(skeleton.x).toBeGreaterThanOrEqual(metrics.details.x + 16);
      expect(skeleton.right).toBeLessThanOrEqual(metrics.details.right - 16 + 0.5);
      expect(skeleton.bottom).toBeLessThanOrEqual(metrics.details.bottom - 16 + 0.5);
    }
  });

  for (const scenario of [
    { width: 768, height: 600, flyerWidth: 330 },
    { width: 1024, height: 768, flyerWidth: 330 },
    { width: 1440, height: 900, flyerWidth: 480 },
  ]) {
    test(`mirrors the real flyer width and detail spacing in the carousel skeleton at ${scenario.width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: scenario.width, height: scenario.height });
      await page.goto("/", { waitUntil: "domcontentloaded" });

      const card = page.getByTestId("ads-carousel-loading");
      await expect(card).toBeVisible({ timeout: 15000 });
      await expect(page.getByTestId("landing-root")).toBeVisible();

      const metrics = await card.evaluate((element) => {
        const flyer = element.children[0];
        const details = element.children[1];

        if (flyer === undefined || details === undefined) {
          return null;
        }

        const rect = (node: Element) => {
          const box = node.getBoundingClientRect();

          return {
            x: box.x,
            y: box.y,
            right: box.right,
            bottom: box.bottom,
            width: box.width,
            height: box.height,
          };
        };

        const cardRect = rect(element);
        const flyerRect = rect(flyer);
        const detailsRect = rect(details);
        const flyerSkeleton = flyer.querySelector('[data-testid="skeleton"]');

        const skeletons = Array.from(element.querySelectorAll('[data-testid="skeleton"]')).map(
          rect,
        );

        const detailsStyle = getComputedStyle(details);

        return {
          card: cardRect,
          flyer: flyerRect,
          details: detailsRect,
          flyerSkeleton: flyerSkeleton === null ? null : rect(flyerSkeleton),
          flexDirection: getComputedStyle(element).flexDirection,
          detailsPaddingLeft: Number.parseFloat(detailsStyle.paddingLeft),
          detailsPaddingRight: Number.parseFloat(detailsStyle.paddingRight),
          detailsPaddingBottom: Number.parseFloat(detailsStyle.paddingBottom),
          skeletons,
        };
      });

      expect(metrics).not.toBeNull();
      if (metrics === null) {
        return;
      }

      expect(metrics.flexDirection).toBe("row");
      expect(metrics.flyer.width).toBeCloseTo(scenario.flyerWidth, 0);
      expect(metrics.details.x).toBeCloseTo(metrics.flyer.right, 0);
      expect(metrics.detailsPaddingLeft).toBe(24);
      expect(metrics.detailsPaddingRight).toBe(24);
      expect(metrics.detailsPaddingBottom).toBe(24);

      expect(metrics.flyerSkeleton).not.toBeNull();
      if (metrics.flyerSkeleton === null) {
        return;
      }

      expect(metrics.flyerSkeleton.x).toBeCloseTo(metrics.flyer.x, 0);
      expect(metrics.flyerSkeleton.y).toBeCloseTo(metrics.flyer.y, 0);
      expect(metrics.flyerSkeleton.width).toBeCloseTo(metrics.flyer.width, 0);
      expect(metrics.flyerSkeleton.height).toBeCloseTo(metrics.flyer.height, 0);

      for (const skeleton of metrics.skeletons) {
        expect(skeleton.x).toBeGreaterThanOrEqual(metrics.card.x);
        expect(skeleton.right).toBeLessThanOrEqual(metrics.card.right + 0.5);
        expect(skeleton.bottom).toBeLessThanOrEqual(metrics.card.bottom + 0.5);
      }

      for (const skeleton of metrics.skeletons.slice(1)) {
        expect(skeleton.x).toBeGreaterThanOrEqual(metrics.details.x + 24 - 0.5);
        expect(skeleton.right).toBeLessThanOrEqual(metrics.details.right - 24 + 0.5);
        expect(skeleton.bottom).toBeLessThanOrEqual(metrics.details.bottom - 24 + 0.5);
      }
    });
  }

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
