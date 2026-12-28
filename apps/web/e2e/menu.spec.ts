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

const PAGE_OF_PRODUCTS = { items: [PRODUCT], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_PHOTOS = { items: [], limit: 20, offset: 0, nextOffset: null };
const PAGE_OF_WORK_ENTRIES = { items: [], limit: 20, offset: 0, nextOffset: null };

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
    } else if (url.includes("businesses.getById")) {
      data = BUSINESS;
    } else if (url.includes("hours.listByBusiness")) {
      data = [{ id: "hour-1", businessId: "biz-casa", day: 1, openMinute: 480, closeMinute: 840 }];
    } else if (url.includes("products.listByBusiness")) {
      data = PAGE_OF_PRODUCTS;
    } else if (url.includes("services.listByBusiness")) {
      data = PAGE_OF_PHOTOS;
    } else if (url.includes("workEntries.listByBusiness")) {
      data = PAGE_OF_WORK_ENTRIES;
    } else if (url.includes("photos.listByBusiness")) {
      data = PAGE_OF_PHOTOS;
    }

    await route.fulfill({ json: { result: { data } } });
  });
}

const COPY = {
  es: {
    labsTagline: "Software a medida",
    business: "Tengo un negocio",
    login: "Iniciar sesión",
    privacy: "Aviso de privacidad",
    terms: "Términos y condiciones",
    report: "Reportar contenido",
    language: "Idioma",
    theme: "Tema",
  },
  en: {
    labsTagline: "Custom software",
    business: "I have a business",
    login: "Sign in",
    privacy: "Privacy notice",
    terms: "Terms and conditions",
    report: "Report content",
    language: "Language",
    theme: "Theme",
  },
} as const;

function copyOf(projectName: string): (typeof COPY)[keyof typeof COPY] {
  return projectName.includes("en") ? COPY.en : COPY.es;
}

async function expectMenuPanelMargins(page: Page): Promise<void> {
  const panel = await page.getByTestId("menu-dialog-panel").boundingBox();
  const viewport = page.viewportSize();

  expect(panel).not.toBeNull();
  expect(viewport).not.toBeNull();

  if (panel === null || viewport === null) {
    return;
  }

  expect(panel.y).toBe(12);
  expect(viewport.width - (panel.x + panel.width)).toBe(12);
  expect(viewport.height - (panel.y + panel.height)).toBeGreaterThan(12);
}

async function expectPlayerMatchesLabsWidth(page: Page): Promise<void> {
  const player = await page.getByTestId("player-dock").boundingBox();
  const card = await page.getByTestId("labs-card").boundingBox();

  expect(player).not.toBeNull();
  expect(card).not.toBeNull();

  if (player === null || card === null) {
    return;
  }

  expect(Math.abs(player.width - card.width)).toBeLessThan(1);
}

async function expectLabsCardAboveActions(page: Page): Promise<void> {
  const card = await page.getByTestId("labs-card").boundingBox();
  const action = await page.getByTestId("menu-business").boundingBox();

  expect(card).not.toBeNull();
  expect(action).not.toBeNull();

  if (card === null || action === null) {
    return;
  }

  expect(card.y + card.height).toBeLessThanOrEqual(action.y);
}

async function expectLegalLinksCentered(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => {
    const container = document.querySelector('[data-testid="menu-legal-links"]');

    const links = ["menu-privacy", "menu-terms", "menu-report"].map((id) =>
      document.querySelector(`[data-testid="${id}"]`),
    );

    if (container === null || links.some((link) => link === null)) {
      return null;
    }

    const box = container.getBoundingClientRect();
    const rects = links.map((link) => link?.getBoundingClientRect());
    const left = Math.min(...rects.map((rect) => rect?.left ?? 0));
    const right = Math.max(...rects.map((rect) => rect?.right ?? 0));

    return {
      containerCenter: box.left + box.width / 2,
      groupCenter: left + (right - left) / 2,
    };
  });

  expect(metrics).not.toBeNull();

  if (metrics === null) {
    return;
  }

  expect(Math.abs(metrics.groupCenter - metrics.containerCenter)).toBeLessThanOrEqual(1);
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the menu screen from the landing header", async ({ page }, testInfo) => {
    const copy = copyOf(testInfo.project.name);

    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("landing-menu").click();
    await page.waitForURL("**/menu");

    await expect(page.getByTestId("menu-screen")).toBeVisible();
    await expect(page.getByTestId("labs-card")).toBeVisible();

    const header = await page.getByTestId("landing-header").boundingBox();
    const main = await page.locator("main").boundingBox();

    expect(header?.y).toBe(8);
    expect(main?.y).toBe(68);

    await expect(page.getByText(copy.labsTagline)).toBeVisible();
    await expect(page.getByText("hola@17labs.mx")).toBeVisible();
    await expect(page.getByText("+52 487 123 4567")).toBeVisible();
    await expect(page.getByText("+52 487 765 4321")).toBeVisible();
    await expect(page.getByText(copy.business)).toBeVisible();
    await expect(page.getByText(copy.login)).toBeVisible();
    await expect(page.getByText(copy.privacy)).toBeVisible();
    await expect(page.getByText(copy.terms)).toBeVisible();
    await expect(page.getByText(copy.report)).toBeVisible();
    await expectLabsCardAboveActions(page);
    await expectPlayerMatchesLabsWidth(page);
    await expectLegalLinksCentered(page);

    const menuCard = page.getByTestId("menu-screen");

    await expect(menuCard.getByText(copy.language)).toHaveCount(0);
    await expect(menuCard.getByText(copy.theme)).toHaveCount(0);

    await page.getByTestId("menu-report").click();
    await page.waitForURL("**/report**");
  });

  test("opens sign in and registration from the phone menu", async ({ page }) => {
    await page.goto("/menu", { waitUntil: "domcontentloaded" });

    await page.getByTestId("menu-login").click();
    await page.waitForURL("**/login");

    await page.goto("/menu", { waitUntil: "domcontentloaded" });
    await page.getByTestId("menu-business").click();
    await page.waitForURL("**/register");
  });

  test("opens the menu screen from a business header", async ({ page }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await page.getByTestId("landing-menu").click();
    await page.waitForURL("**/menu");

    await expect(page.getByTestId("menu-screen")).toBeVisible();
  });
});

test.describe("narrow phone menu", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("scales the menu text and the 17 Labs mark with the viewport", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("landing-menu").click();
    await page.waitForURL("**/menu");

    await expect(page.getByTestId("menu-screen")).toBeVisible();

    const titleSize = await page
      .getByTestId("menu-business-title")
      .evaluate((element) => getComputedStyle(element).fontSize);

    const taglineSize = await page
      .getByTestId("labs-tagline")
      .evaluate((element) => getComputedStyle(element).fontSize);

    const markWidth = await page
      .getByTestId("labs-card")
      .locator("svg")
      .first()
      .evaluate((element) => getComputedStyle(element).width);

    expect(titleSize).toBe("13px");
    expect(taglineSize).toBe("11px");
    expect(markWidth).toBe("46px");
  });
});

test.describe("tablet menu", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("opens sign in and registration from the tablet menu", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("landing-menu").click();
    await page.getByTestId("menu-login").click();
    await page.waitForURL("**/login");

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("landing-menu").click();
    await page.getByTestId("menu-business").click();
    await page.waitForURL("**/register");
  });

  test("opens the tablet menu as an overlay and closes it", async ({ page }, testInfo) => {
    const copy = copyOf(testInfo.project.name);

    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("landing-menu").click();

    await expect(page.getByTestId("menu-dialog")).toBeVisible();
    await expect(page.getByTestId("labs-card")).toBeVisible();
    await expect(page.getByText("hola@17labs.mx")).toBeVisible();
    await expect(page.getByText("+52 487 123 4567")).toBeVisible();
    await expect(page.getByText("+52 487 765 4321")).toBeVisible();
    await expect(page.getByText(copy.business)).toBeVisible();
    await expectLabsCardAboveActions(page);
    await expectMenuPanelMargins(page);
    await expectLegalLinksCentered(page);

    await page.getByTestId("menu-dialog-close").click();
    await expect(page.getByTestId("menu-dialog")).toHaveCount(0);

    await page.getByTestId("landing-menu").click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("menu-dialog")).toHaveCount(0);

    await page.getByTestId("landing-menu").click();
    await page.getByTestId("menu-dialog-backdrop").click();
    await expect(page.getByTestId("menu-dialog")).toHaveCount(0);

    await expect(page).toHaveURL("/");
  });
});

test.describe("wide menu", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("opens the tablet menu as an overlay from the wide header", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByTestId("landing-menu").click();

    await expect(page.getByTestId("menu-dialog")).toBeVisible();
    await expect(page.getByTestId("labs-card")).toBeVisible();
    await expect(page.getByTestId("menu-dialog-panel")).toHaveCSS("width", "400px");
    await expectMenuPanelMargins(page);
  });
});

test.describe("tablet business menu", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("opens the overlay from a business header and keeps the route", async ({ page }) => {
    await page.goto("/business?id=biz-casa", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("business-detail")).toBeVisible();
    await page.getByTestId("landing-menu").click();

    await expect(page.getByTestId("menu-dialog")).toBeVisible();
    await expect(page).toHaveURL(/\/business/);

    await page.getByTestId("menu-dialog-close").click();
    await expect(page.getByTestId("menu-dialog")).toHaveCount(0);
  });
});
