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

  test("shows the product detail skeleton while the detail loads", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/product?id=prod-1", { waitUntil: "domcontentloaded" });

    const skeleton = page.getByTestId("product-detail-loading");
    await expect(skeleton).toBeVisible({ timeout: 15000 });
    await expect(skeleton.locator('[data-testid="skeleton"]').first()).toBeVisible();
  });

  test("shows the service detail skeleton while the detail loads", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/service?id=svc-1", { waitUntil: "domcontentloaded" });

    const skeleton = page.getByTestId("service-detail-loading");
    await expect(skeleton).toBeVisible({ timeout: 15000 });
    await expect(skeleton.locator('[data-testid="skeleton"]').first()).toBeVisible();
  });

  test("shows the assistant sidebar skeleton while the sponsored list loads", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("landing-list-skeletons")).toBeVisible({ timeout: 15000 });
  });

  test("keeps skeleton layouts matched to the viewport before hydration", async ({ browser }) => {
    const desktop = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      javaScriptEnabled: false,
    });

    const desktopPage = await desktop.newPage();

    await desktopPage.goto("/", { waitUntil: "domcontentloaded" });

    const landing = await desktopPage.evaluate(() => {
      const carousel = document.querySelector('[data-testid="ads-carousel-loading"]');
      const flyer = document.querySelector('[data-testid="ads-carousel-loading-flyer"]');

      if (carousel === null || flyer === null) return null;

      return {
        direction: getComputedStyle(carousel).flexDirection,
        flyerWidth: flyer.getBoundingClientRect().width,
      };
    });
    expect(landing?.direction).toBe("row");
    expect(landing?.flyerWidth).toBeCloseTo(330, 0);

    await desktopPage.goto("/business?id=abc", { waitUntil: "domcontentloaded" });

    const business = await desktopPage.evaluate(() => {
      const card = document.querySelector('[data-testid="business-detail-skeleton-card"]');
      const catalog = document.querySelector(".skeleton-bd-catalog");
      const handle = document.querySelector(".skeleton-bd-handle");
      const avatar = document.querySelector(".skeleton-bd-avatar");

      if (card === null || catalog === null || handle === null || avatar === null) return null;

      return {
        cardWidth: card.getBoundingClientRect().width,
        catalogDisplay: getComputedStyle(catalog).display,
        handleDisplay: getComputedStyle(handle).display,
        avatarWidth: avatar.getBoundingClientRect().width,
      };
    });
    expect(business?.cardWidth).toBeCloseTo(380, 0);
    expect(business?.catalogDisplay).toBe("flex");
    expect(business?.handleDisplay).toBe("none");
    expect(business?.avatarWidth).toBeCloseTo(80, 0);

    await desktopPage.goto("/product?id=abc", { waitUntil: "domcontentloaded" });

    const product = await desktopPage.evaluate(() => {
      const header = document.querySelector(".skeleton-cd-header");
      const visual = document.querySelector(".skeleton-cd-visual");

      if (header === null || visual === null) return null;

      return {
        headerDisplay: getComputedStyle(header).display,
        visualWidth: visual.getBoundingClientRect().width,
      };
    });
    expect(product?.headerDisplay).toBe("flex");
    expect(product?.visualWidth).toBeCloseTo(400, 0);

    await desktopPage.goto("/assistant", { waitUntil: "domcontentloaded" });
    const assistant = await desktopPage.evaluate(() => {
      const sidebar = document.querySelector(".skeleton-assistant-sidebar");
      const search = document.querySelector(".skeleton-assistant-search");

      if (sidebar === null || search === null) return null;

      return {
        sidebarDisplay: getComputedStyle(sidebar).display,
        sidebarWidth: sidebar.getBoundingClientRect().width,
        searchDisplay: getComputedStyle(search).display,
      };
    });
    expect(assistant?.sidebarDisplay).toBe("flex");
    expect(assistant?.sidebarWidth).toBeCloseTo(300, 0);
    expect(assistant?.searchDisplay).toBe("none");
    await desktop.close();

    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      javaScriptEnabled: false,
    });

    const mobilePage = await mobile.newPage();

    await mobilePage.goto("/", { waitUntil: "domcontentloaded" });

    const mobileLanding = await mobilePage.evaluate(() => {
      const carousel = document.querySelector('[data-testid="ads-carousel-loading"]');
      return carousel === null ? null : getComputedStyle(carousel).flexDirection;
    });
    expect(mobileLanding).toBe("column");

    await mobilePage.goto("/business?id=abc", { waitUntil: "domcontentloaded" });

    const mobileBusiness = await mobilePage.evaluate(() => {
      const catalog = document.querySelector(".skeleton-bd-catalog");
      const handle = document.querySelector(".skeleton-bd-handle");
      const avatar = document.querySelector(".skeleton-bd-avatar");

      if (catalog === null || handle === null || avatar === null) return null;

      return {
        catalogDisplay: getComputedStyle(catalog).display,
        handleDisplay: getComputedStyle(handle).display,
        avatarWidth: avatar.getBoundingClientRect().width,
      };
    });
    expect(mobileBusiness?.catalogDisplay).toBe("none");
    expect(mobileBusiness?.handleDisplay).toBe("flex");
    expect(mobileBusiness?.avatarWidth).toBeCloseTo(72, 0);

    await mobilePage.goto("/product?id=abc", { waitUntil: "domcontentloaded" });

    const mobileProduct = await mobilePage.evaluate(() => {
      const header = document.querySelector(".skeleton-cd-header");
      return header === null ? null : getComputedStyle(header).display;
    });
    expect(mobileProduct).toBe("none");

    await mobilePage.goto("/assistant", { waitUntil: "domcontentloaded" });

    const mobileAssistant = await mobilePage.evaluate(() => {
      const sidebar = document.querySelector(".skeleton-assistant-sidebar");
      const search = document.querySelector(".skeleton-assistant-search");

      if (sidebar === null || search === null) return null;

      return {
        sidebarDisplay: getComputedStyle(sidebar).display,
        searchDisplay: getComputedStyle(search).display,
      };
    });
    expect(mobileAssistant?.sidebarDisplay).toBe("none");
    expect(mobileAssistant?.searchDisplay).toBe("flex");
    await mobile.close();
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

      const skeletons = Array.from(element.querySelectorAll('[data-testid="skeleton"]'))
        .map(rect)
        .filter((box) => box.width > 0 && box.height > 0);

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
