import { resolve } from "node:path";
import { seedAuthenticatedSession } from "@aqui-suena/web/e2e/support/e2e-session";
import { expect, type Page, test } from "@playwright/test";

// Owner registration happy path: the browser session is seeded (see
// e2e-session.ts) and every `/trpc/*` call is answered locally, so the flow
// runs the real screens, the real draft hook and its debounced saves without an
// API server.

type DraftPayload = {
  readonly classification: { readonly category: string | null };
  readonly details: { readonly name: string };
  readonly plan: { readonly planId: string | null; readonly billingPeriod: string };
  readonly flyer: { readonly ownsMedia: boolean };
  readonly catalog: { readonly products: readonly { readonly name: string }[] };
};

// Playwright loads this suite from apps/web (pnpm --filter web).
const FLYER_IMAGE = resolve(__dirname, "../app/icon.png");

async function routeBackend(
  page: Page,
  recorded: { readonly reads: string[]; readonly saves: DraftPayload[] },
): Promise<void> {
  await page.route("**/trpc/**", async (route) => {
    const { pathname } = new URL(route.request().url());

    if (pathname === "/trpc/businessDrafts.get") {
      recorded.reads.push(pathname);
      await route.fulfill({ json: { result: { data: null } } });
      return;
    }

    if (pathname === "/trpc/businessDrafts.save") {
      const payload = JSON.parse(route.request().postData() ?? "null") as DraftPayload | null;

      if (payload !== null) {
        recorded.saves.push(payload);
      }

      await route.fulfill({ json: { result: { data: null } } });
      return;
    }

    if (pathname === "/trpc/spots.status") {
      await route.fulfill({ json: { result: { data: { enabled: false, eligible: false } } } });
      return;
    }

    await route.fulfill({ json: { result: { data: null } } });
  });

  await page.route("**/auth/v1/**", (route) =>
    route.fulfill({
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,POST,OPTIONS",
      },
      json: {},
    }),
  );
}

test("walks the owner registration from category to publish", async ({ page }) => {
  await seedAuthenticatedSession(page);

  const recorded = { reads: [] as string[], saves: [] as DraftPayload[] };

  await routeBackend(page, recorded);

  await page.goto("/owner/register", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("business-category-screen")).toBeVisible();

  await page.getByTestId("business-category-food").click();
  await page.getByTestId("business-continue").click();

  await expect(page).toHaveURL(/\/owner\/register\/details\?category=food$/u);
  await expect(page.getByTestId("business-details-screen")).toBeVisible();

  await page.getByTestId("business-name").fill("Taquería Casa Rosa");
  await page.getByTestId("business-phone").fill("4871078749");
  await page.getByTestId("business-address").fill("Calle Hidalgo 214");
  await page.getByTestId("business-ownership").click();
  await page.getByTestId("business-continue").click();

  await expect(page).toHaveURL(/\/owner\/register\/plan$/u);
  await page.getByTestId("business-plan-cta-commerce").click();

  await expect(page).toHaveURL(/\/owner\/register\/flyer$/u);

  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByTestId("business-flyer-upload").click(),
  ]);

  await chooser.setFiles(FLYER_IMAGE);
  await page.getByTestId("business-flyer-ownership").click();
  await page.getByTestId("business-flyer-submit").click();

  await expect(page).toHaveURL(/\/owner\/register\/products$/u);
  await page.getByTestId("business-products-add").click();

  await expect(page).toHaveURL(/\/owner\/register\/products\/form$/u);
  await page.getByTestId("business-product-name").fill("Cuernito");
  await page.getByTestId("business-product-price").fill("40");
  await page.getByTestId("business-product-ownership").click();
  await page.getByTestId("business-product-save").click();

  await expect(page).toHaveURL(/\/owner\/register\/products$/u);
  await expect(page.getByTestId("business-products-screen")).toBeVisible();
  await page.getByTestId("business-products-publish").click();

  await expect(page).toHaveURL(/\/owner\/register\/publish$/u);
  await expect(page.getByTestId("business-publish-screen")).toBeVisible();

  expect(recorded.reads).toHaveLength(1);
  await expect.poll(() => recorded.saves.at(-1)?.catalog.products.length ?? 0).toBeGreaterThan(0);

  const latest = recorded.saves.at(-1);

  expect(latest?.classification.category).toBe("food");
  expect(latest?.details.name).toBe("Taquería Casa Rosa");
  expect(latest?.plan).toMatchObject({ planId: "commerce" });
  expect(latest?.flyer.ownsMedia).toBe(true);
  expect(latest?.catalog.products.map((product) => product.name)).toContain("Cuernito");
});
