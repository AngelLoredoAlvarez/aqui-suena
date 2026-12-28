import { expect, test } from "@playwright/test";

const SUGGESTIONS = [
  {
    kind: "corrected_query",
    label: '¿Quisiste decir "chocolate"?',
    query: "postres de chocolate",
  },
  { kind: "category", label: "Buscar postres", query: "postres" },
];

const LOW_CONFIDENCE_REPLY = {
  reply: "No encontré negocios que vendan postres de chocolatte.",
  fallback: true,
  links: [],
  suggestions: SUGGESTIONS,
  conversation: null,
};

const FOLLOW_UP_REPLY = {
  reply: "Estos negocios venden postres:",
  fallback: false,
  links: [],
  conversation: null,
};

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  test(`renders and sends low-confidence suggestions on ${viewport.name}`, async ({ page }) => {
    const requests: string[] = [];

    await page.route("**/trpc/support.chat", async (route) => {
      requests.push(route.request().postData() ?? "");

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          result: { data: requests.length === 1 ? LOW_CONFIDENCE_REPLY : FOLLOW_UP_REPLY },
        }),
      });
    });

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    await page.getByTestId("support-chat-input").fill("postres de chocolatte");
    await page.getByTestId("support-chat-send").click();

    const group = page.getByTestId("support-chat-reply-suggestions");
    const first = page.getByTestId("support-chat-reply-suggestion-0");
    const second = page.getByTestId("support-chat-reply-suggestion-1");
    const bubble = page.locator('[data-testid^="support-chat-message-assistant-"]').last();

    await expect(group).toBeVisible();
    await expect(group).toHaveAttribute("aria-label", /^(Sugerencias|Suggestions)$/u);
    await expect(first).toHaveText('¿Quisiste decir "chocolate"?');
    await expect(second).toHaveText("Buscar postres");

    const bubbleBox = await bubble.boundingBox();
    const groupBox = await group.boundingBox();

    expect(bubbleBox).not.toBeNull();
    expect(groupBox).not.toBeNull();
    expect(groupBox?.y ?? 0).toBeGreaterThan((bubbleBox?.y ?? 0) + (bubbleBox?.height ?? 0) - 1);
    expect(Math.abs((groupBox?.x ?? 0) - (bubbleBox?.x ?? 0))).toBeLessThanOrEqual(2);

    const overflow = await group.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await first.click();

    await expect(page.getByText("postres de chocolate", { exact: true })).toBeVisible();
    await expect(page.getByText("Estos negocios venden postres:", { exact: true })).toBeVisible();
    await expect(page.getByTestId("support-chat-reply-suggestions")).toHaveCount(0);
    expect(requests).toHaveLength(2);
    expect(requests[1]).toContain("postres de chocolate");
  });
}

test("wraps long suggestion labels within the mobile chat width", async ({ page }) => {
  const longLabel = '¿Quisiste decir "hamburguesa clásica con queso y jitomate"?';

  await page.route("**/trpc/support.chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        result: {
          data: {
            reply: "No encontré negocios que vendan hamburguezas.",
            fallback: true,
            links: [],
            suggestions: [{ kind: "corrected_query", label: longLabel, query: "hamburguesa" }],
            conversation: null,
          },
        },
      }),
    });
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/assistant", { waitUntil: "domcontentloaded" });

  await page.getByTestId("support-chat-input").fill("hamburguezas");
  await page.getByTestId("support-chat-send").click();

  const group = page.getByTestId("support-chat-reply-suggestions");
  const chip = page.getByTestId("support-chat-reply-suggestion-0");
  const chat = page.getByTestId("support-chat");

  await expect(chip).toBeVisible();
  await expect(chip).toHaveText(longLabel);

  const groupBox = await group.boundingBox();
  const chipBox = await chip.boundingBox();
  const chatBox = await chat.boundingBox();

  expect(groupBox).not.toBeNull();
  expect(chipBox).not.toBeNull();
  expect(chatBox).not.toBeNull();
  expect(chipBox?.width ?? 0).toBeLessThanOrEqual(groupBox?.width ?? 0);
  expect(chipBox?.width ?? 0).toBeLessThanOrEqual(chatBox?.width ?? 0);
  expect(chipBox?.height ?? 0).toBeGreaterThan(30);
  expect(
    (await chip.evaluate((element) => element.scrollWidth - element.clientWidth)) ?? 1,
  ).toBeLessThanOrEqual(1);
});
