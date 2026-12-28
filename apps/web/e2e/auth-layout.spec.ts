import { layoutVariantForWidth } from "@aqui-suena/config/breakpoints";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { expect, type Page, test } from "@playwright/test";

async function fulfillTrpc(page: Page): Promise<void> {
  await page.route(/\/trpc\//, async (route) => {
    const url = route.request().url();

    const data = url.includes("listener.getStatus")
      ? {
          station: { id: "test-station", name: "Test Station" },
          activeUrl: "https://example.com/stream.mp3",
          listeners: 0,
        }
      : { enabled: true };

    await route.fulfill({ json: { result: { data } } });
  });
}

type AuthLayout = {
  cardTop: number;
  cardBottom: number;
  headerBottom: number;
  playerTop: number;
  legalHeight: number;
  credentialsRow: boolean;
};

async function measure(page: Page, testID: string): Promise<AuthLayout> {
  return page.evaluate((id) => {
    const screen = document.querySelector(`[data-testid="${id}"]`);
    const card = screen?.firstElementChild;
    const header = document.querySelector('[data-testid="landing-header"]');
    const player = document.querySelector('[data-testid="player-dock"]');

    const legal = Array.from(document.querySelectorAll("span")).find((element) => {
      const text = element.textContent ?? "";

      return text.startsWith("Al continuar aceptas") || text.startsWith("By continuing");
    });

    return {
      cardTop: card?.getBoundingClientRect().top ?? 0,
      cardBottom: card?.getBoundingClientRect().bottom ?? 0,
      headerBottom: header?.getBoundingClientRect().bottom ?? 0,
      playerTop: player?.getBoundingClientRect().top ?? 0,
      legalHeight: legal?.getBoundingClientRect().height ?? 0,
      credentialsRow: document.querySelector('[data-testid="register-credentials-row"]') !== null,
    };
  }, testID);
}

test.beforeEach(async ({ page }) => {
  await fulfillTrpc(page);
});

test("keeps the auth cards inside the viewport above the player dock", async ({ page }) => {
  for (const entry of [
    { path: authRoutes.signIn, testID: "login-screen" },
    { path: authRoutes.createAccount, testID: "register-screen" },
  ]) {
    await page.goto(entry.path, { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId(entry.testID)).toBeVisible();

    for (const viewport of [
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(page.getByTestId(entry.testID)).toHaveAttribute(
        "data-variant",
        layoutVariantForWidth(viewport.width),
      );
      await expect(page.getByTestId("player-dock")).toBeVisible();

      const layout = await measure(page, entry.testID);

      expect(layout.cardBottom).toBeLessThanOrEqual(layout.playerTop);
      expect(layout.legalHeight).toBeLessThanOrEqual(40);
    }
  }
});

test("shows the shared scrollbar while hovering and hides it when idle", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(authRoutes.signIn, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("login-screen")).toHaveAttribute("data-variant", "mobile");
  await expect(page.getByTestId("landing-header")).toBeVisible();

  const thumb = page.getByTestId("auth-scroll-thumb");

  await expect(thumb).toHaveAttribute("data-visible", "false");

  await page.getByTestId("auth-scroll").hover();
  await expect(thumb).toHaveAttribute("data-visible", "true");

  await page.getByTestId("player-dock").hover();
  await expect(thumb).toHaveAttribute("data-visible", "false");
});

test("centers the social button content", async ({ page }) => {
  await page.goto(authRoutes.signIn, { waitUntil: "domcontentloaded" });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByTestId("login-screen")).toHaveAttribute(
      "data-variant",
      layoutVariantForWidth(viewport.width),
    );

    for (const provider of ["google", "facebook"]) {
      const metrics = await page.evaluate((id) => {
        const button = document.querySelector(`[data-testid="auth-social-${id}"]`);
        const labelText = button?.getAttribute("aria-label");
        const badgeText = id === "google" ? "G" : "f";

        if (button === null || labelText === null) {
          return null;
        }

        const spans = Array.from(button.querySelectorAll("span"));
        const label = spans.find((element) => element.textContent === labelText);
        const badgeTextSpan = spans.find((element) => element.textContent === badgeText);
        const badge = badgeTextSpan?.parentElement;

        if (label === undefined || badge === null || badge === undefined) {
          return null;
        }

        const buttonRect = button.getBoundingClientRect();
        const labelRect = label.getBoundingClientRect();
        const badgeRect = badge.getBoundingClientRect();
        const groupLeft = Math.min(labelRect.left, badgeRect.left);
        const groupRight = Math.max(labelRect.right, badgeRect.right);

        return {
          buttonCenter: buttonRect.left + buttonRect.width / 2,
          groupCenter: groupLeft + (groupRight - groupLeft) / 2,
          labelFontSize: Number.parseFloat(getComputedStyle(label).fontSize),
        };
      }, provider);

      expect(metrics).not.toBeNull();

      if (metrics === null) {
        continue;
      }

      expect(Math.abs(metrics.groupCenter - metrics.buttonCenter)).toBeLessThanOrEqual(1);
      expect(metrics.labelFontSize).toBeGreaterThanOrEqual(14);
    }
  }
});

test("keeps the legal notice on one line at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(authRoutes.signIn, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("landing-header")).toBeVisible();

  const readMetrics = async () =>
    page.evaluate(() => {
      const legal = document.querySelector('[data-testid="auth-legal-notice"]');

      if (legal === null) {
        return null;
      }

      const rect = legal.getBoundingClientRect();

      return {
        height: rect.height,
        scrollWidth: legal.scrollWidth,
        clientWidth: legal.clientWidth,
      };
    });

  await expect
    .poll(async () => {
      const metrics = await readMetrics();

      return metrics !== null && metrics.scrollWidth <= metrics.clientWidth + 1;
    })
    .toBe(true);

  const metrics = await readMetrics();

  expect(metrics).not.toBeNull();

  if (metrics === null) {
    return;
  }

  expect(metrics.height).toBeLessThanOrEqual(20);
});

test("balances the card space above and below", async ({ page }) => {
  for (const entry of [
    { path: authRoutes.signIn, testID: "login-screen" },
    { path: authRoutes.createAccount, testID: "register-screen" },
  ]) {
    await page.goto(entry.path, { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId(entry.testID)).toBeVisible();

    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(page.getByTestId(entry.testID)).toHaveAttribute(
        "data-variant",
        layoutVariantForWidth(viewport.width),
      );
      await expect(page.getByTestId("landing-header")).toBeVisible();
      await expect(page.getByTestId("player-dock")).toBeVisible();

      const layout = await measure(page, entry.testID);
      const topGap = layout.cardTop - layout.headerBottom;
      const bottomGap = layout.playerTop - layout.cardBottom;

      expect(Math.abs(topGap - bottomGap)).toBeLessThanOrEqual(1);
    }
  }
});

test("aligns the auth player with the header and keeps the bottom margin", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(authRoutes.signIn, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("landing-header")).toBeVisible();
  await expect(page.getByTestId("player-dock")).toBeVisible();

  const header = await page.getByTestId("landing-header").boundingBox();
  const player = await page.getByTestId("player-dock").boundingBox();

  expect(header).not.toBeNull();
  expect(player).not.toBeNull();

  if (header === null || player === null) {
    return;
  }

  expect(player.x).toBe(header.x + 24);
  expect(player.x + player.width).toBe(header.x + header.width - 24);
  expect(1080 - (player.y + player.height)).toBe(12);
});

test("pairs the register credentials only on tablet", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(authRoutes.createAccount, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("register-credentials-row")).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByTestId("register-credentials-row")).toHaveCount(0);
});
