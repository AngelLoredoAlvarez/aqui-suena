// @vitest-environment jsdom

import { AppChrome } from "@aqui-suena/web/app/app-chrome";
import { HomeClient } from "@aqui-suena/web/app/home-client";
import MenuPage from "@aqui-suena/web/app/menu/page";
import { act, createElement, type ReactElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const shell = vi.hoisted(() => ({
  pathname: "/business",
  menuOpen: true,
  authenticated: true,
  responsive: {
    isWide: true,
    isDesktop: false,
    variant: "tablet" as "mobile" | "tablet" | "web",
  },
  signOut: vi.fn(),
  router: {
    back: vi.fn(),
    push: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => shell.pathname,
  useRouter: () => shell.router,
}));

vi.mock("@aqui-suena/web/app/use-responsive", () => ({
  useResponsive: () => shell.responsive,
}));

vi.mock("@aqui-suena/web/app/tray-bridge", () => ({
  trayBridge: {},
}));

vi.mock("@aqui-suena/ui/state", () => ({
  loadPersistedPlayerCardPosition: () => undefined,
  savePersistedPlayerCardPosition: () => {},
}));

vi.mock("@aqui-suena/ui/player-landing", async () => {
  const React = await import("react");

  return {
    PlayerLanding: () => React.createElement("div", { "data-testid": "player-landing" }),
  };
});

vi.mock("@aqui-suena/ui/player-landing/components/landing-header", async () => {
  const React = await import("react");

  return {
    LandingHeader: ({ onBack, showBack }: { onBack?: () => void; showBack?: boolean }) =>
      React.createElement(
        "div",
        {
          "data-testid": "landing-header",
          "data-show-back": String(showBack ?? false),
        },
        showBack === true && onBack !== undefined
          ? React.createElement(
              "button",
              { type: "button", "data-testid": "landing-back", onClick: onBack },
              "back",
            )
          : null,
      ),
    LandingHeaderSkeleton: () =>
      React.createElement("div", { "data-testid": "landing-header-skeleton" }),
  };
});

vi.mock("tamagui", async () => {
  const React = await import("react");

  return {
    YStack: ({ children }: { children?: ReactNode }) => React.createElement("div", null, children),
  };
});

vi.mock("@aqui-suena/ui/menu/use-menu-controller", async () => {
  const React = await import("react");

  return {
    useMenuController: () => {
      const [open, setOpen] = React.useState(shell.menuOpen);

      return {
        open,
        toggle: () => setOpen((current) => !current),
        close: () => setOpen(false),
      };
    },
  };
});

vi.mock("@aqui-suena/ui/menu/use-menu-auth-actions", () => ({
  useMenuAuthActions: ({ push, close }: { push: (path: string) => void; close?: () => void }) => ({
    authenticated: shell.authenticated,
    onCreateAccount: () => {
      close?.();
      push("/register");
    },
    onLogin: () => {
      close?.();
      push("/login");
    },
    onMyBusinesses: () => {
      close?.();
      push("/owner");
    },
    onSignOut: () => {
      close?.();
      shell.signOut();
      push("/");
    },
  }),
}));

vi.mock("@aqui-suena/web/app/lazy-menu-dialog", async () => {
  const React = await import("react");

  return {
    LazyMenuDialog: ({
      onClose,
      onReport,
      onCreateAccount,
      onLogin,
      onMyBusinesses,
      onSignOut,
      authenticated,
    }: {
      onClose: () => void;
      onReport: () => void;
      onCreateAccount?: () => void;
      onLogin?: () => void;
      onMyBusinesses?: () => void;
      onSignOut?: () => void;
      authenticated?: boolean;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "menu-dialog",
          "data-authenticated": String(authenticated ?? false),
        },
        React.createElement("button", { type: "button", onClick: onClose }, "close"),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-report", onClick: onReport },
          "report",
        ),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-business", onClick: onCreateAccount },
          "business",
        ),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-login", onClick: onLogin },
          "login",
        ),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-my-businesses", onClick: onMyBusinesses },
          "my-businesses",
        ),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-sign-out", onClick: onSignOut },
          "signout",
        ),
      ),
  };
});

vi.mock("@aqui-suena/ui/menu/components/menu-screen", async () => {
  const React = await import("react");

  return {
    MenuScreen: ({
      onReport,
      onSignOut,
      authenticated,
    }: {
      onReport: () => void;
      onSignOut?: () => void;
      authenticated?: boolean;
    }) =>
      React.createElement(
        "div",
        {
          "data-testid": "menu-screen",
          "data-authenticated": String(authenticated ?? false),
        },
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-report", onClick: onReport },
          "report",
        ),
        React.createElement(
          "button",
          { type: "button", "data-testid": "menu-sign-out", onClick: onSignOut },
          "signout",
        ),
      ),
  };
});

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderComponent(element: ReactElement): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });
}

function click(testID: string): void {
  const button = container?.querySelector<HTMLButtonElement>(`[data-testid="${testID}"]`);

  expect(button).not.toBeNull();

  act(() => {
    button?.click();
  });
}

beforeEach(() => {
  shell.pathname = "/business";
  shell.menuOpen = true;
  shell.authenticated = true;
  shell.responsive = { isWide: true, isDesktop: false, variant: "tablet" };
  shell.signOut.mockClear();
  shell.router.back.mockClear();
  shell.router.push.mockClear();
});

afterEach(() => {
  if (root !== null) {
    act(() => {
      root?.unmount();
    });
  }

  container?.remove();
  root = null;
  container = null;
  delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

describe("web menu shell session wiring", () => {
  it("passes the authenticated session to the tablet dialog in AppChrome and signs out", () => {
    renderComponent(
      createElement(AppChrome, null, createElement("div", { "data-testid": "page-content" })),
    );

    expect(container?.querySelector('[data-testid="page-content"]')).not.toBeNull();
    expect(
      container?.querySelector('[data-testid="menu-dialog"]')?.getAttribute("data-authenticated"),
    ).toBe("true");

    click("menu-sign-out");

    expect(shell.signOut).toHaveBeenCalledOnce();
    expect(shell.router.push).toHaveBeenCalledWith("/");
    expect(container?.querySelector('[data-testid="menu-dialog"]')).toBeNull();
  });

  it("opens the owner portal from the signed-in menu", () => {
    renderComponent(
      createElement(AppChrome, null, createElement("div", { "data-testid": "page-content" })),
    );

    click("menu-my-businesses");

    expect(shell.router.push).toHaveBeenCalledWith("/owner");
    expect(container?.querySelector('[data-testid="menu-dialog"]')).toBeNull();
  });

  it("passes the authenticated session to the landing dialog and signs out", () => {
    renderComponent(createElement(HomeClient, {}));

    expect(
      container?.querySelector('[data-testid="menu-dialog"]')?.getAttribute("data-authenticated"),
    ).toBe("true");

    click("menu-sign-out");

    expect(shell.signOut).toHaveBeenCalledOnce();
    expect(shell.router.push).toHaveBeenCalledWith("/");
    expect(container?.querySelector('[data-testid="menu-dialog"]')).toBeNull();
  });

  it("passes the authenticated session to the phone menu screen and signs out", () => {
    shell.responsive = { isWide: false, isDesktop: false, variant: "mobile" };
    renderComponent(createElement(MenuPage));

    expect(
      container?.querySelector('[data-testid="menu-screen"]')?.getAttribute("data-authenticated"),
    ).toBe("true");

    click("menu-sign-out");

    expect(shell.signOut).toHaveBeenCalledOnce();
    expect(shell.router.push).toHaveBeenCalledWith("/");
  });

  it("uses registration step navigation from the shared header back control on mobile", () => {
    shell.pathname = "/owner/register";
    shell.responsive = { isWide: false, isDesktop: false, variant: "mobile" };
    renderComponent(createElement(AppChrome, null, createElement("div")));

    expect(
      container?.querySelector('[data-testid="landing-header"]')?.getAttribute("data-show-back"),
    ).toBe("true");

    click("landing-back");

    expect(shell.router.push).toHaveBeenCalledWith("/owner");
    expect(shell.router.back).not.toHaveBeenCalled();
  });

  it.each(["tablet", "web"] as const)(
    "shows the registration back control in the shared header on %s",
    (variant) => {
      shell.pathname = "/owner/register";
      shell.responsive = {
        isWide: true,
        isDesktop: variant === "web",
        variant,
      };
      renderComponent(createElement(AppChrome, null, createElement("div")));

      expect(
        container?.querySelector('[data-testid="landing-header"]')?.getAttribute("data-show-back"),
      ).toBe("true");
      expect(container?.querySelector('[data-testid="landing-back"]')).not.toBeNull();

      click("landing-back");

      expect(shell.router.push).toHaveBeenCalledWith("/owner");
    },
  );

  it("shows the back control on other non-landing views and hides the shared header on the landing", () => {
    shell.pathname = "/business";
    shell.responsive = { isWide: true, isDesktop: true, variant: "web" };
    renderComponent(createElement(AppChrome, null, createElement("div")));

    expect(
      container?.querySelector('[data-testid="landing-header"]')?.getAttribute("data-show-back"),
    ).toBe("true");
    expect(container?.querySelector('[data-testid="landing-back"]')).not.toBeNull();
  });

  it("returns from the plan step to the business details form in the shared header on mobile", () => {
    shell.pathname = "/owner/register/plan";
    shell.responsive = { isWide: false, isDesktop: false, variant: "mobile" };
    renderComponent(createElement(AppChrome, null, createElement("div")));

    click("landing-back");

    expect(shell.router.push).toHaveBeenCalledWith("/owner/register/details");
    expect(shell.router.back).not.toHaveBeenCalled();
  });

  it("keeps the shared header on compact search", () => {
    shell.pathname = "/search";
    shell.responsive = { isWide: false, isDesktop: false, variant: "mobile" };

    renderComponent(createElement(AppChrome, null, createElement("div")));

    expect(container?.querySelector('[data-testid="landing-header"]')).not.toBeNull();
  });

  it("keeps the shared header on compact report", () => {
    shell.pathname = "/report";
    shell.responsive = { isWide: false, isDesktop: false, variant: "mobile" };

    renderComponent(createElement(AppChrome, null, createElement("div")));

    expect(container?.querySelector('[data-testid="landing-header"]')).not.toBeNull();
  });
});
