import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { expect, test } from "@playwright/test";

test("sends the owner home to sign-in without a session", async ({ page }) => {
  await page.goto("/owner", { waitUntil: "domcontentloaded" });

  await expect(page).toHaveURL(new RegExp(`${authRoutes.signIn.replaceAll("/", "\\/")}$`));
  await expect(page.getByTestId("login-screen")).toBeVisible();
});

test("renders the registration category screen without a session", async ({ page }) => {
  await page.goto("/owner/register", { waitUntil: "domcontentloaded" });

  await expect(page.getByTestId("business-category-screen")).toBeVisible();
});
