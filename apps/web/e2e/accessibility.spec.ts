import { expect, test } from "@playwright/test";

test.describe("app shell landmarks", () => {
  test("exposes one main landmark on the landing", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("main")).toHaveCount(1);
  });

  test("exposes one main landmark on a non-landing route", async ({ page }) => {
    await page.goto("/search");

    await expect(page.getByRole("main")).toHaveCount(1);
  });
});

test.describe("tablet landing header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("leaves the designed top margin above the header", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("landing-header")).toBeVisible();
    const header = await page.getByTestId("landing-header").boundingBox();

    expect(header?.y).toBe(8);
  });
});

test.describe("mobile search header", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hides the shared header on the search route", async ({ page }) => {
    await page.goto("/search");

    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByTestId("landing-header")).toHaveCount(0);
  });
});

test.describe("tablet search header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps the shared header on the search route", async ({ page }) => {
    await page.goto("/search");

    await expect(page.getByTestId("mobile-search")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
  });
});

test.describe("mobile assistant header", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hides the shared header on the assistant route", async ({ page }) => {
    await page.goto("/assistant");

    await expect(page.getByTestId("support-chat")).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.getByTestId("landing-header")).toHaveCount(0);
  });
});

test.describe("tablet assistant header", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("keeps the shared header on the assistant route", async ({ page }) => {
    await page.goto("/assistant");

    await expect(page.getByTestId("support-chat")).toBeVisible();
    await expect(page.getByTestId("landing-header")).toHaveCount(1);
  });
});
