import { expect, type Page, test } from "@playwright/test";

async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      (window as unknown as { __AQUI_SUENA_HYDRATED__?: boolean }).__AQUI_SUENA_HYDRATED__ === true,
  );
}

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

const WORK_PHOTO = {
  id: "photo-work-1",
  businessId: "biz-casa",
  kind: "work",
  workEntryId: "work-svc-1",
  productId: null,
  url: "/icon.png",
};

const PAGE_OF_PRODUCTS = { items: [PRODUCT], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_SERVICES = { items: [SERVICE], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_WORK_ENTRIES = { items: [WORK_ENTRY], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_PHOTOS = { items: [WORK_PHOTO], limit: 20, offset: 0, nextOffset: null };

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
  phone: null,
  address: null,
  logoUrl: null,
  match: "name",
  product: null,
};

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
      data = [SEARCH_RESULT];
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

async function expectPlayerBottomGap(page: Page, gap: number): Promise<void> {
  const bottomGap = await page
    .getByTestId("player-dock")
    .evaluate((element) => window.innerHeight - element.getBoundingClientRect().bottom);

  expect(bottomGap).toBe(gap);
}

async function expectCardsPlayerGap(page: Page, gap: number): Promise<void> {
  const cardsGap = await page.evaluate(() => {
    const detail = document.querySelector('[data-testid="business-detail"]');
    const row = detail?.firstElementChild;
    const dock = document.querySelector('[data-testid="player-dock"]');

    if (!row || !dock) return null;

    return dock.getBoundingClientRect().top - row.getBoundingClientRect().bottom;
  });

  expect(cardsGap).toBe(gap);
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test.describe("mobile web business navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("leaves the designed top margin above the business detail header", async ({ page }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-detail")).toBeVisible();
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });

  test("places the brand right of back and search left of assistant, and returns home from the brand", async ({
    page,
  }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("landing-brand")).toBeVisible();

    const back = await page.getByTestId("landing-back").boundingBox();
    const brand = await page.getByTestId("landing-brand").boundingBox();
    const search = await page.getByTestId("landing-search").boundingBox();
    const assistant = await page.getByTestId("landing-assistant").boundingBox();
    const menu = await page.getByTestId("landing-menu").boundingBox();
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(back).not.toBeNull();
    expect(brand).not.toBeNull();
    expect(search).not.toBeNull();
    expect(assistant).not.toBeNull();
    expect(menu).not.toBeNull();
    expect(header).not.toBeNull();
    if (
      back !== null &&
      brand !== null &&
      search !== null &&
      assistant !== null &&
      menu !== null &&
      header !== null
    ) {
      expect(brand.x).toBeGreaterThanOrEqual(back.x + back.width - 1);
      expect(search.x).toBeGreaterThanOrEqual(brand.x + brand.width - 1);
      expect(assistant.x).toBeGreaterThanOrEqual(search.x + search.width - 1);
      expect(menu.x + menu.width).toBeLessThanOrEqual(header.x + header.width + 1);
    }

    await page.getByTestId("landing-brand").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("landing-root")).toBeVisible();
    await expect(page.getByTestId("landing-brand")).toHaveCount(0);

    const landingSearch = await page.getByTestId("landing-search").boundingBox();
    const landingAssistant = await page.getByTestId("landing-assistant").boundingBox();

    expect(landingSearch).not.toBeNull();
    expect(landingAssistant).not.toBeNull();
    if (landingSearch !== null && landingAssistant !== null) {
      expect(landingSearch.x + landingSearch.width).toBeLessThanOrEqual(landingAssistant.x + 1);
    }
  });

  test("labels contractor carousel cards as Ver servicios", async ({ page }) => {
    await page.route(/\/trpc\/ads\.carousel/, async (route) => {
      await route.fulfill({
        json: {
          result: {
            data: [{ ...ADS[0], category: "trades", plan: "trades" }],
          },
        },
      });
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("ads-carousel-view-business")).toContainText(
      /Ver servicios|View services/,
    );
  });

  test("opens the business and its products from the landing CTA", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("ads-carousel-view-business").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByText("Casa Rosa")).toBeVisible();

    await page.getByTestId("business-detail-products").click();
    await page.waitForURL("**/business/products?id=biz-casa");

    await expect(page.getByTestId("business-products")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
    await expect(
      page.getByTestId("business-detail-product-prod-1").getByText("Cuernito"),
    ).toBeVisible();
    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("landing-back")).toBeVisible();
    await expect(page.getByTestId("landing-assistant")).toBeVisible();
    await expect(page.getByTestId("landing-language")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toBeVisible();
    await expect(page.getByTestId("landing-menu")).toBeVisible();
    const productsHeader = await page.getByTestId("landing-header").boundingBox();

    expect(productsHeader?.y).toBe(8);

    await page.goBack();
    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-logo")).toContainText("CR");
    await expect(page.getByTestId("business-detail-service-svc-1")).toHaveCount(0);
    await page.getByTestId("business-detail-services").click();
    await page.waitForURL("**/business/services?id=biz-casa");
    await expect(page.getByTestId("business-services")).toBeVisible();
    await expect(page.getByTestId("business-services-scroll-thumb")).toHaveCount(1);
    const serviceRow = page.getByTestId("business-detail-service-svc-1");
    await expect(serviceRow).toBeVisible();
    await expect(serviceRow).toContainText("Reparación de fugas");
    await expect(serviceRow.getByText("Reparación de fugas")).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId("business-detail")).toBeVisible();
    await page.getByTestId("business-detail-products").click();
    await page.waitForURL("**/business/products?id=biz-casa");
    await expect(page.getByTestId("business-products")).toBeVisible();

    await page.getByTestId("business-detail-product-prod-1").click();
    await page.waitForURL("**/product?id=prod-1");

    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("landing-back")).toBeVisible();
    await expect(page.getByTestId("landing-assistant")).toBeVisible();
    await expect(page.getByTestId("landing-language")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toBeVisible();
    await expect(page.getByTestId("landing-menu")).toBeVisible();
    const productHeader = await page.getByTestId("landing-header").boundingBox();

    expect(productHeader?.y).toBe(8);
    await expect(page.getByText("Cuernito")).toBeVisible();
    await expect(page.getByTestId("product-detail-whatsapp")).toBeInViewport();
    const cta = await page.getByTestId("product-detail-whatsapp").boundingBox();
    const dock = await page.getByTestId("player-dock").boundingBox();

    expect(cta).not.toBeNull();
    expect(dock).not.toBeNull();
    if (cta !== null && dock !== null) {
      expect(dock.y - (cta.y + cta.height)).toBeLessThan(40);
    }
  });

  test("opens a service detail from the services list", async ({ page }) => {
    await page.goto("/business/services?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-services")).toBeVisible();
    await expect(
      page.getByTestId("business-detail-service-svc-1").getByTestId("optimized-image"),
    ).toBeVisible();
    await page.getByTestId("business-detail-service-svc-1").click();
    await page.waitForURL("**/service?id=svc-1");

    await expect(page.getByTestId("service-detail")).toBeVisible();
    await expect(page.getByText("Reparación de fugas")).toBeVisible();
    await expect(
      page.getByTestId("service-detail-visual").getByTestId("optimized-image"),
    ).toBeVisible();
    await expect(page.getByTestId("service-detail-whatsapp")).toBeInViewport();
  });

  test("opens the business from the search results", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the assistant search results", async ({ page }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });
});

test.describe("tablet web business navigation", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("uses the tablet sidebar width in the assistant", async ({ page }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    const sidebar = await page.getByTestId("landing-sidebar").boundingBox();
    expect(sidebar?.width).toBe(300);
  });

  test("returns to the landing from the brand", async ({ page }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await page.getByTestId("landing-brand").click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("landing-root")).toBeVisible();
  });

  test("opens the business from the tablet sidebar", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();

    const cardBox = await page.getByTestId("business-detail").evaluate((element) => {
      const row = element.firstElementChild;
      const first = row?.firstElementChild;
      return first?.getBoundingClientRect().toJSON() ?? null;
    });
    expect(cardBox?.width).toBe(380);

    await expect(page.getByTestId("landing-brand-mark")).toBeVisible();
    await expect(page.getByTestId("landing-search")).toBeVisible();
    await expect(page.getByTestId("landing-back")).toBeVisible();
    await expect(page.getByTestId("player-dock")).toBeVisible();
    await expectPlayerBottomGap(page, 12);
    await expectCardsPlayerGap(page, 12);
    await expect(page.getByTestId("business-detail-phone")).toBeVisible();
    await expect(page.getByTestId("business-detail-address")).toBeVisible();
    await expect(page.getByTestId("business-detail-hours")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-whatsapp")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-directions")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-call")).toHaveCount(0);
  });

  test("renders the product detail with the photo left and the info card right", async ({
    page,
  }) => {
    await page.goto("/product?id=prod-1", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expect(page.getByTestId("landing-search")).toBeVisible();
    const photo = await page.getByTestId("product-detail-photo").boundingBox();
    const info = await page.getByTestId("product-detail-whatsapp").boundingBox();

    expect(photo).not.toBeNull();
    expect(info).not.toBeNull();
    if (photo !== null && info !== null) {
      expect(Math.round(photo.width)).toBe(400);
      expect(info.x).toBeGreaterThan(photo.x + photo.width);
    }
  });
});

test.describe("wide web business navigation", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("opens the business from the landing sidebar", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
    await expect(page.getByTestId("landing-brand-mark")).toBeVisible();
    await expect(page.getByTestId("landing-search")).toBeVisible();
    await expect(page.getByTestId("landing-back")).toBeVisible();
    await expect(page.getByTestId("landing-menu")).toBeVisible();
    await expect(page.getByTestId("player-dock")).toBeVisible();
    await expectPlayerBottomGap(page, 12);
    await expectCardsPlayerGap(page, 12);
    await expect(page.getByTestId("business-detail-phone")).toBeVisible();
    await expect(page.getByTestId("business-detail-address")).toBeVisible();
    await expect(page.getByTestId("business-detail-hours")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-whatsapp")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-directions")).toBeVisible();
    await expect(page.getByTestId("business-detail-action-call")).toHaveCount(0);
  });

  test("opens the business from the wide advertisement CTA", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("ads-carousel-view-business").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the landing sidebar search results", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the wide search results", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the assistant sidebar", async ({ page }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    const sidebar = await page.getByTestId("landing-sidebar").boundingBox();
    expect(sidebar?.width).toBe(380);

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("sends the products route to the web business detail", async ({ page }) => {
    await page.goto("/business/products?id=biz-casa", { waitUntil: "domcontentloaded" });

    await page.waitForURL("**/business?id=biz-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
  });

  test("sends the services route to the web business detail", async ({ page }) => {
    await page.goto("/business/services?id=biz-casa", { waitUntil: "domcontentloaded" });

    await page.waitForURL("**/business?id=biz-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-service-svc-1")).toBeVisible();
  });

  test("keeps the player on the wide product detail", async ({ page }) => {
    await page.goto("/product?id=prod-1", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("product-detail")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("landing-search")).toBeVisible();
    await expect(page.getByTestId("player-dock")).toBeVisible();
    await expectPlayerBottomGap(page, 12);
  });

  test("opens a service detail from the wide business detail", async ({ page }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await page.getByTestId("business-detail-service-svc-1").click();
    await page.waitForURL("**/service?id=svc-1");

    await expect(page.getByTestId("service-detail")).toBeVisible();
    await expect(page.getByText("Reparación de fugas")).toBeVisible();
    await expect(page.getByTestId("service-detail-whatsapp")).toBeVisible();
    await expect(page.getByTestId("player-dock")).toBeVisible();
  });
});
