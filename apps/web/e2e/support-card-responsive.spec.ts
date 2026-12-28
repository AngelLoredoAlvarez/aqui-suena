import { expect, test } from "@playwright/test";

const REPLY = {
  reply:
    "Estos negocios venden hamburguesas:\n\n" +
    "‣ Burger House | Dirección: Av. Juárez #120, Zona Centro | Teléfono: +52 487 200 1010 | Horarios: lun–sáb 12:00 PM–10:00 PM; cerrado dom\n" +
    "‣ La Parrilla | Dirección: Calle Hidalgo #45 | Horarios: dom 1:00 PM–11:00 PM; mar–sáb 1:00 PM–11:00 PM; cerrado lun\n" +
    "‣ Lonchería Sofía | Dirección: Calle Morelos #45, Zona Centro | Teléfono: +52 487 123 4567 | Horarios: lun–sáb 9:00 AM–6:00 PM; cerrado dom\n" +
    "‣ Taquería Ejemplo | Dirección: Av. Principal #10 | Teléfono: +52 487 555 0101 | Horarios: mar 9:00 AM–3:00 PM",
  fallback: false,
  links: [
    {
      kind: "business",
      businessId: "biz-burger",
      label: "Burger House",
      channel: "organic",
    },
    {
      kind: "business",
      businessId: "biz-parrilla",
      label: "La Parrilla",
      channel: "organic",
    },
    {
      kind: "business",
      businessId: "biz-loncheria",
      label: "Lonchería Sofía",
      channel: "organic",
    },
    {
      kind: "business",
      businessId: "biz-taqueria",
      label: "Taquería Ejemplo",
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

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`renders responsive business cards on ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    const input = page.getByTestId("support-chat-input");
    await expect(input).toBeVisible();
    await input.fill("¿dónde hay hamburguesas?");
    await page.getByTestId("support-chat-send").click();

    await expect(page.getByText("Burger House")).toBeVisible();
    await expect(page.getByText("Dirección: Av. Juárez #120, Zona Centro")).toBeVisible();

    const chat = page.getByTestId("support-chat");
    const chatBox = await chat.boundingBox();
    expect(chatBox).not.toBeNull();

    const cards = page.locator('[data-testid^="support-chat-business-card-"]');
    await expect(cards).toHaveCount(3);

    for (let index = 0; index < 3; index += 1) {
      const card = cards.nth(index);
      const box = await card.boundingBox();

      expect(box).not.toBeNull();
      expect(box?.width ?? 0).toBeGreaterThan(0);
      expect(box?.width ?? 0).toBeLessThanOrEqual((chatBox?.width ?? 0) + 1);

      const overflow = await card.evaluate((element) => element.scrollWidth - element.clientWidth);

      expect(overflow).toBeLessThanOrEqual(1);
    }

    const moreCard = page.getByTestId("support-chat-more-businesses");
    const moreBox = await moreCard.boundingBox();

    expect(moreBox).not.toBeNull();
    expect(moreBox?.width ?? 0).toBeLessThan((chatBox?.width ?? 0) - 20);

    await moreCard.click();
    await expect(cards).toHaveCount(4);
    await expect(page.getByText("Taquería Ejemplo")).toBeVisible();

    const documentOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );

    expect(documentOverflow).toBeLessThanOrEqual(1);
  });
}
