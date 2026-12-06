import { expect, type Page, test } from "@playwright/test";

const BUSINESS = {
  id: "biz-casa",
  name: "Casa Rosa",
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  phone: null,
  address: null,
  delivery: true,
};

const PRODUCT = {
  id: "prod-1",
  businessId: "biz-casa",
  name: "Cuernito",
  description: null,
  price: 4000,
};

const PAGE_OF_PRODUCTS = { items: [PRODUCT], limit: 20, offset: 0, nextOffset: null };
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
    opensAt: "9:00",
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
    } else if (url.includes("photos.listByBusiness")) {
      data = PAGE_OF_PHOTOS;
    }

    await route.fulfill({ json: { result: { data } } });
  });
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test.describe("mobile web business navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the business and its products from the landing CTA", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("ads-carousel-view-business").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByText("Casa Rosa")).toBeVisible();

    await page.getByTestId("business-detail-products").click();
    await page.waitForURL("**/business/products?id=biz-casa");

    await expect(page.getByTestId("business-products")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
  });

  test("opens the business from the search results", async ({ page }) => {
    await page.goto("/search");

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });
});

test.describe("tablet web business navigation", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("opens the business from the tablet sidebar", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
  });
});

test.describe("wide web business navigation", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("opens the business from the landing sidebar", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
  });

  test("opens the business from the wide advertisement CTA", async ({ page }) => {
    await page.goto("/");

    await page.getByTestId("ads-carousel-view-business").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the wide search results", async ({ page }) => {
    await page.goto("/search");

    await page.getByTestId("sidebar-search-input").fill("casa");
    await page.getByTestId("business-card-search-casa").click();

    await page.waitForURL("**/business?id=search-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("opens the business from the assistant sidebar", async ({ page }) => {
    await page.goto("/assistant");

    await page.getByTestId("business-card-biz-casa").click();
    await page.waitForURL("**/business?id=biz-casa");

    await expect(page.getByTestId("business-detail")).toBeVisible();
  });

  test("sends the products route to the web business detail", async ({ page }) => {
    await page.goto("/business/products?id=biz-casa");

    await page.waitForURL("**/business?id=biz-casa");
    await expect(page.getByTestId("business-detail")).toBeVisible();
    await expect(page.getByTestId("business-detail-product-prod-1")).toBeVisible();
  });
});
