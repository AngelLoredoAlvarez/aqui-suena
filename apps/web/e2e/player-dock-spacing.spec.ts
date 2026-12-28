import { expect, type Page, test } from "@playwright/test";

const BUSINESS = {
  id: "biz-casa",
  name: "Casa Rosa",
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  phone: "4871078749",
  address: "Calle Hidalgo 214, Centro",
  delivery: true,
  isOpen: true,
};

const PRODUCT = {
  id: "prod-1",
  businessId: "biz-casa",
  name: "Cuernito",
  description: null,
  price: 4000,
};

const SERVICE = {
  id: "svc-1",
  businessId: "biz-casa",
  name: "Reparación de fugas",
  description: "Detección y reparación en tubería",
  basePrice: 40000,
};

const WORK_ENTRY = {
  id: "work-svc-1",
  businessId: "biz-casa",
  title: "Reparación de fugas",
  description: null,
};

const PAGE_OF_PRODUCTS = { items: [PRODUCT], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_SERVICES = { items: [SERVICE], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_WORK_ENTRIES = { items: [WORK_ENTRY], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_PHOTOS = { items: [], limit: 20, offset: 0, nextOffset: null };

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
    } else if (url.includes("support.history")) {
      data = { messages: [] };
    } else if (url.includes("ads.carousel")) {
      data = ADS;
    } else if (url.includes("businesses.getById")) {
      data = BUSINESS;
    } else if (url.includes("hours.listByBusiness")) {
      data = [{ id: "hour-1", businessId: "biz-casa", day: 1, openMinute: 480, closeMinute: 840 }];
    } else if (url.includes("products.listByBusiness")) {
      data = PAGE_OF_PRODUCTS;
    } else if (url.includes("services.listByBusiness")) {
      data = PAGE_OF_SERVICES;
    } else if (url.includes("products.getById")) {
      data = PRODUCT;
    } else if (url.includes("services.getById")) {
      data = SERVICE;
    } else if (url.includes("workEntries.listByBusiness")) {
      data = PAGE_OF_WORK_ENTRIES;
    } else if (url.includes("photos.listByBusiness")) {
      data = PAGE_OF_PHOTOS;
    }

    await route.fulfill({ json: { result: { data } } });
  });
}

type Spacing = {
  headerBottom: number;
  dockTop: number;
  dockBottom: number;
  contentTop: number | null;
  contentBottom: number | null;
  viewportHeight: number;
};

async function readSpacing(page: Page, target: string): Promise<Spacing> {
  return page.evaluate((kind) => {
    const rect = (element: Element | null): DOMRect | null =>
      element === null ? null : element.getBoundingClientRect();

    const header = rect(document.querySelector('[data-testid="landing-header"]'));
    const dock = rect(document.querySelector('[data-testid="player-dock"]'));

    let contentTop: Element | null = null;
    let contentBottom: Element | null = null;

    if (kind === "business") {
      contentTop =
        document.querySelector('[data-testid="business-detail"]')?.firstElementChild ?? null;

      contentBottom = contentTop;
    } else if (kind === "products") {
      contentTop =
        document.querySelector('[data-testid="business-products"]')?.firstElementChild
          ?.firstElementChild?.firstElementChild ?? null;

      contentBottom = contentTop;
    } else if (kind === "product") {
      const root = document.querySelector('[data-testid="product-detail"]');

      contentTop = root?.firstElementChild ?? null;
      contentBottom = root?.lastElementChild ?? null;
    } else if (kind === "service") {
      const root = document.querySelector('[data-testid="service-detail"]');

      contentTop = root?.firstElementChild ?? null;
      contentBottom = root?.lastElementChild ?? null;
    } else if (kind === "assistant") {
      const chat = document.querySelector('[data-testid="support-chat"]');

      let node = chat?.parentElement ?? null;

      while (node !== null && node.querySelector('[data-testid="sidebar-search-input"]') === null) {
        node = node.parentElement;
      }

      contentTop = node;
      contentBottom = node;
    } else if (kind === "auth") {
      contentTop = document.querySelector('[data-testid="auth-scroll"]');
      contentBottom = contentTop;
    }

    const topRect = rect(contentTop);
    const bottomRect = rect(contentBottom);

    return {
      headerBottom: header?.bottom ?? 0,
      dockTop: dock?.top ?? 0,
      dockBottom: dock?.bottom ?? 0,
      contentTop: topRect?.top ?? null,
      contentBottom: bottomRect?.bottom ?? null,
      viewportHeight: window.innerHeight,
    };
  }, target);
}

async function openLandingWithDockTop(page: Page): Promise<void> {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("landing-root")).toBeVisible({ timeout: 15000 });
  await page
    .getByRole("button", { name: /Mover reproductor arriba o abajo|Move player up or down/ })
    .click();
}

async function openBusiness(page: Page): Promise<void> {
  await page.getByTestId("ads-carousel-view-business").click();
  await page.waitForURL("**/business?id=biz-casa");
  await expect(page.getByTestId("business-detail")).toBeVisible();
}

async function returnHome(page: Page): Promise<void> {
  await page.getByTestId("landing-brand").first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("landing-root")).toBeVisible();
}

async function expectDockSpacing(
  page: Page,
  target: string,
  { contentGap, bottomGap }: { contentGap: number | null; bottomGap: number },
): Promise<void> {
  const spacing = await readSpacing(page, target);

  expect(spacing.dockTop - spacing.headerBottom).toBe(12);

  if (contentGap !== null) {
    expect(spacing.contentTop).not.toBeNull();
    if (spacing.contentTop !== null) {
      expect(spacing.contentTop - spacing.dockBottom).toBe(contentGap);
    }
  }

  expect(spacing.contentBottom).not.toBeNull();
  if (spacing.contentBottom !== null) {
    expect(spacing.viewportHeight - spacing.contentBottom).toBe(bottomGap);
  }
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test.describe("player dock top spacing on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps a single 12 px gap around the dock on every route", async ({ page }) => {
    await openLandingWithDockTop(page);

    await openBusiness(page);
    await expectDockSpacing(page, "business", { contentGap: 12, bottomGap: 16 });

    await page.getByTestId("business-detail-products").click();
    await page.waitForURL("**/business/products?id=biz-casa");
    await expect(page.getByTestId("business-products")).toBeVisible();
    await expectDockSpacing(page, "products", { contentGap: 12, bottomGap: 16 });

    await page.getByTestId("business-detail-product-prod-1").click();
    await page.waitForURL("**/product?id=prod-1");
    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expectDockSpacing(page, "product", { contentGap: 12, bottomGap: 16 });

    await returnHome(page);
    await page.getByTestId("landing-assistant").click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expectDockSpacing(page, "assistant", { contentGap: 12, bottomGap: 16 });

    await returnHome(page);
    await page.getByTestId("landing-menu").click();
    await expect(page).toHaveURL(/\/menu$/);
    await expect(page.getByTestId("menu-screen")).toBeVisible();
    const menuSpacing = await readSpacing(page, "menu");
    expect(menuSpacing.dockTop - menuSpacing.headerBottom).toBe(12);

    await page.getByTestId("menu-login").click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId("login-screen")).toBeVisible();
    const auth = await readSpacing(page, "auth");
    expect(auth.dockTop - auth.headerBottom).toBe(12);
    expect(auth.contentTop).toBe(auth.dockBottom);
    expect(auth.contentBottom).toBe(844 - 16);
  });
});

test.describe("player dock top spacing on tablet", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps a single 12 px gap around the dock on wide routes", async ({ page }) => {
    await openLandingWithDockTop(page);

    await openBusiness(page);
    await expectDockSpacing(page, "business", { contentGap: 12, bottomGap: 12 });

    await page.getByTestId("business-detail-product-prod-1").click();
    await page.waitForURL("**/product?id=prod-1");
    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expectDockSpacing(page, "product", { contentGap: 12, bottomGap: 12 });

    await returnHome(page);
    await page.getByTestId("landing-assistant").click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expectDockSpacing(page, "assistant", { contentGap: 12, bottomGap: 16 });

    await returnHome(page);
    await page.getByTestId("landing-menu").click();
    await expect(page.getByTestId("menu-dialog")).toBeVisible();
    await page.getByTestId("menu-login").click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId("login-screen")).toBeVisible();
    const auth = await readSpacing(page, "auth");
    expect(auth.dockTop - auth.headerBottom).toBe(12);
    expect(auth.contentTop).toBe(auth.dockBottom);
    expect(auth.contentBottom).toBe(768 - 16);
  });
});

test.describe("player dock top spacing on desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("keeps a single 12 px gap around the dock on wide routes", async ({ page }) => {
    await openLandingWithDockTop(page);

    await openBusiness(page);
    await expectDockSpacing(page, "business", { contentGap: 12, bottomGap: 12 });

    await page.getByTestId("business-detail-product-prod-1").click();
    await page.waitForURL("**/product?id=prod-1");
    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expectDockSpacing(page, "product", { contentGap: 12, bottomGap: 12 });

    await returnHome(page);
    await page.getByTestId("landing-assistant").click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expectDockSpacing(page, "assistant", { contentGap: 12, bottomGap: 12 });

    await returnHome(page);
    await page.getByTestId("landing-menu").click();
    await expect(page.getByTestId("menu-dialog")).toBeVisible();
    await page.getByTestId("menu-login").click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId("login-screen")).toBeVisible();
    const auth = await readSpacing(page, "auth");
    expect(auth.dockTop - auth.headerBottom).toBe(12);
    expect(auth.contentTop).toBe(auth.dockBottom);
    expect(auth.contentBottom).toBe(900 - 12);
  });
});

test("keeps the wide service detail bottom dock gap single", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("business-detail")).toBeVisible();
  await page.getByTestId("business-detail-service-svc-1").click();
  await expect(page).toHaveURL(/\/service\?id=svc-1/);
  await expect(page.getByTestId("service-detail")).toBeVisible();

  const spacing = await readSpacing(page, "service");
  expect(spacing.dockTop - (spacing.contentBottom ?? 0)).toBe(12);
  expect(spacing.viewportHeight - spacing.dockBottom).toBe(12);
});

test("keeps the wide product detail bottom dock gap single", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("business-detail")).toBeVisible();
  await page.getByTestId("business-detail-product-prod-1").click();
  await expect(page).toHaveURL(/\/product\?id=prod-1/);
  await expect(page.getByTestId("product-detail")).toBeVisible();

  const spacing = await readSpacing(page, "product");
  expect(spacing.dockTop - (spacing.contentBottom ?? 0)).toBe(12);
  expect(spacing.viewportHeight - spacing.dockBottom).toBe(12);
});
