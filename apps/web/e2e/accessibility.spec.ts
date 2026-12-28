import { THEME_STORAGE_KEY } from "@aqui-suena/ui/state/theme";
import { expect, test } from "@playwright/test";

test.describe("app shell landmarks", () => {
  test("exposes one main landmark on the landing", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("main")).toHaveCount(1);
  });

  test("exposes one main landmark on a non-landing route", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("main")).toHaveCount(1);
  });
});

test.describe("tablet landing header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("leaves the designed top margin above the header", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("landing-header")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toHaveCount(1);
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });
});

test.describe("mobile search header", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps the shared header on the search route", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
    await expect(page.getByTestId("landing-theme")).toHaveCount(1);
    await expect(page.getByTestId("landing-back")).toHaveCount(1);
    await expect(page.getByTestId("mobile-search-back")).toHaveCount(0);
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });
});

test.describe("tablet search header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps the shared header on the search route", async ({ page }) => {
    await page.goto("/search", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toHaveCount(1);
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
  });
});

test.describe("mobile assistant header", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("keeps the shared header on the assistant route without the theme toggle", async ({
    page,
  }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
    await expect(page.getByTestId("landing-search")).toHaveCount(1);
    await expect(page.getByTestId("landing-theme")).toHaveCount(0);
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });
});

test.describe("tablet assistant header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps the shared header on the assistant route", async ({ page }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toHaveCount(1);
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
    await expect(page.getByTestId("landing-search")).toHaveCount(0);
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });
});

test.describe("web assistant header", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("keeps the shared header flush on the wide layout", async ({ page }) => {
    await page.goto("/assistant", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expect(page.getByTestId("landing-theme")).toHaveCount(1);
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
    await expect(page.getByTestId("landing-search")).toHaveCount(0);
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(0);
  });
});

test.describe("mobile landing theme toggle", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("switches the palette and persists the choice", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const toggle = page.getByTestId("landing-theme");

    await expect(toggle).toBeVisible();
    await expect(toggle.locator("circle")).toHaveCount(1);
    await toggle.click();
    await expect(toggle.locator("circle")).toHaveCount(0);
    await expect(page.getByTestId("landing-root")).toHaveCSS(
      "background-color",
      "rgb(246, 243, 238)",
    );
    expect(
      await page.evaluate(
        (storageKey) => window.localStorage.getItem(storageKey),
        THEME_STORAGE_KEY,
      ),
    ).toBe("brasa");

    await page.reload();
    await expect(page.getByTestId("landing-root")).toHaveCSS(
      "background-color",
      "rgb(246, 243, 238)",
    );
    await expect(page.getByTestId("landing-theme").locator("circle")).toHaveCount(0);
  });
});
