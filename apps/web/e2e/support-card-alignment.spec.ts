import { expect, test } from "@playwright/test";

const REPLY = {
  reply:
    "Estos negocios venden hamburguesas:\n\n" +
    "‣ Lonchería Sofía | Dirección: Av. Juárez #300, Zona Centro, Riververde | Teléfono: +52 487 100 0004 | Horarios: lun–sáb 1:00 PM–10:00 PM; cerrado dom\n" +
    "‣ Kiosco Ana | Abierto",
  fallback: false,
  links: [
    {
      kind: "business",
      businessId: "biz-sofia",
      label: "Lonchería Sofía",
      channel: "organic",
    },
    {
      kind: "business",
      businessId: "biz-kiosco",
      label: "Kiosco Ana",
      channel: "organic",
    },
  ],
  conversation: null,
};

test.beforeEach(async ({ page }) => {
  await page.route("**/trpc/support.chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: { data: REPLY } }),
    });
  });
});

test("renders highlighted businesses as left-aligned featured cards", async ({ page }) => {
  const featuredReply = {
    reply:
      "Estos negocios venden hamburguesas:\n\n" +
      "‣ Lonchería Sofía | Dirección: Av. Juárez #300, Zona Centro, Riververde | Horarios: lun–sáb 1:00 PM–10:00 PM; cerrado dom\n\n" +
      "Otras opciones destacadas:\n" +
      "★ El Sazón de Ale | Comida casera · platos del día | Dirección: Av. Juárez #300, Zona Centro | Horarios: lun–sáb 1:00 PM–10:00 PM | Destacado\n" +
      "★ Cafe Central | Café de olla | Destacado",
    fallback: false,
    links: [
      {
        kind: "business",
        businessId: "biz-sofia",
        label: "Lonchería Sofía",
        channel: "organic",
      },
      {
        kind: "business",
        businessId: "biz-sazon",
        label: "El Sazón de Ale",
        channel: "highlighted",
      },
      {
        kind: "flyer",
        businessId: "biz-cafe",
        flyerId: "flyer-cafe",
        label: "Cafe Central",
        channel: "highlighted",
      },
    ],
    conversation: null,
  };

  await page.route("**/trpc/support.chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: { data: featuredReply } }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/assistant", { waitUntil: "domcontentloaded" });

  await page.getByTestId("support-chat-input").fill("¿dónde hay hamburguesas?");
  await page.getByTestId("support-chat-send").click();

  const chat = page.getByTestId("support-chat");
  const chatBox = await chat.boundingBox();
  const featured = page.getByTestId("support-chat-business-card-biz-sazon");
  const compact = page.getByTestId("support-chat-business-card-biz-cafe");

  await expect(featured).toBeVisible();
  await expect(compact).toBeVisible();
  await expect(featured.getByText("Destacado", { exact: true })).toBeVisible();
  await expect(compact.getByText("Destacado", { exact: true })).toBeVisible();
  await expect(featured.getByText("Comida casera · platos del día", { exact: true })).toBeVisible();
  await expect(compact.getByText("Café de olla", { exact: true })).toBeVisible();

  await expect(
    featured.getByText("Dirección: Av. Juárez #300, Zona Centro", { exact: true }),
  ).toHaveCSS("text-align", "left");

  const compactBox = await compact.boundingBox();

  expect(chatBox).not.toBeNull();
  expect(compactBox).not.toBeNull();
  expect(compactBox?.width ?? 0).toBeLessThan((chatBox?.width ?? 0) / 2);

  await expect(page.locator('[data-testid^="support-chat-link-"]')).toHaveCount(0);

  await expect(featured).toHaveRole("button");
  await featured.click();
  await expect(page).toHaveURL(/\/business\?id=biz-sazon/);
});

test("opens the business from a featured card with a product link", async ({ page }) => {
  const productFeaturedReply = {
    reply:
      "Estos negocios venden hamburguesas:\n\n" +
      "★ Destacado Food | Comida casera con promociones. | Destacado",
    fallback: false,
    links: [
      {
        kind: "product",
        businessId: "biz-destacado",
        productId: "prod-burger",
        mediaId: "med-burger",
        label: "Hamburguesa clásica",
        channel: "highlighted",
      },
    ],
    conversation: null,
  };

  await page.route("**/trpc/support.chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: { data: productFeaturedReply } }),
    });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/assistant", { waitUntil: "domcontentloaded" });

  await page.getByTestId("support-chat-input").fill("¿dónde hay hamburguesas?");
  await page.getByTestId("support-chat-send").click();

  const card = page.getByTestId("support-chat-business-card-biz-destacado");

  await expect(card).toBeVisible();
  await expect(card).toHaveRole("button");
  await card.click();
  await expect(page).toHaveURL(/\/business\?id=biz-destacado/);
});

test("hugs the content width for non-featured recommendation cards and the more card", async ({
  page,
}) => {
  const linkReply = {
    reply:
      "Estos negocios venden hamburguesas:\n\n• Burger House\n• La Parrilla\n• Lonchería Sofía",
    fallback: false,
    links: Array.from({ length: 5 }, (_, index) => ({
      kind: "business",
      businessId: `biz-link-${index + 1}`,
      label: `Negocio ${index + 1}`,
      channel: "organic",
    })),
    conversation: null,
  };

  await page.route("**/trpc/support.chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ result: { data: linkReply } }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/assistant", { waitUntil: "domcontentloaded" });

  await page.getByTestId("support-chat-input").fill("¿dónde hay hamburguesas?");
  await page.getByTestId("support-chat-send").click();

  const chatBox = await page.getByTestId("support-chat").boundingBox();
  const firstLink = await page.getByTestId("support-chat-link-business-biz-link-1").boundingBox();
  const moreCard = await page.getByTestId("support-chat-more-links").boundingBox();

  expect(chatBox).not.toBeNull();
  expect(firstLink).not.toBeNull();
  expect(moreCard).not.toBeNull();
  expect(firstLink?.width ?? 0).toBeLessThan((chatBox?.width ?? 0) - 20);
  expect(moreCard?.width ?? 0).toBeLessThan((chatBox?.width ?? 0) - 20);
});

test("left-aligns business details and hugs the text width", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/assistant", { waitUntil: "domcontentloaded" });

  await page.getByTestId("support-chat-input").fill("¿dónde hay hamburguesas?");
  await page.getByTestId("support-chat-send").click();

  const chat = page.getByTestId("support-chat");
  const cards = page.locator('[data-testid^="support-chat-business-card-"]');

  await expect(cards).toHaveCount(2);

  const chatBox = await chat.boundingBox();
  const firstCardBox = await cards.nth(0).boundingBox();
  const secondCardBox = await cards.nth(1).boundingBox();

  expect(chatBox).not.toBeNull();
  expect(firstCardBox).not.toBeNull();
  expect(secondCardBox).not.toBeNull();

  expect(secondCardBox?.width ?? 0).toBeLessThan((chatBox?.width ?? 0) / 2);
  expect(firstCardBox?.x).toBeCloseTo(secondCardBox?.x ?? 0, 0);

  await expect(
    page.getByText("Dirección: Av. Juárez #300, Zona Centro, Riververde", { exact: true }),
  ).toHaveCSS("text-align", "left");
  await expect(page.getByText("Abierto", { exact: true })).toHaveCSS("text-align", "left");

  for (let index = 0; index < 2; index += 1) {
    const card = cards.nth(index);
    const overflow = await card.evaluate((element) => element.scrollWidth - element.clientWidth);

    expect(overflow).toBeLessThanOrEqual(1);
  }
});
