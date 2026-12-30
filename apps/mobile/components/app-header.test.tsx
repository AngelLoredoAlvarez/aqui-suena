// @vitest-environment jsdom

import { MobileAppHeader } from "@aqui-suena/mobile/components/app-header";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  back: vi.fn(),
  push: vi.fn(),
  canGoBack: vi.fn(),
}));

const navigation = vi.hoisted(() => ({
  pathname: "/",
  params: {} as Record<string, string>,
}));

const menuSession = vi.hoisted(() => ({
  authenticated: false,
  signOut: vi.fn(),
}));

vi.mock("expo-router", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => router,
  useLocalSearchParams: () => navigation.params,
}));

vi.mock("tamagui", () => ({
  YStack: ({ children, pt }: { children?: React.ReactNode; pt?: number }) =>
    React.createElement("div", { "data-testid": "header-shell", "data-pt": pt }, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  LandingHeader: ({
    variant,
    onBack,
    onOpenHome,
    onOpenSearch,
    onOpenAssistant,
    onOpenMenu,
    showBack,
    showSearch,
    showThemeToggle,
  }: {
    variant: string;
    onBack?: () => void;
    onOpenHome?: () => void;
    onOpenSearch?: () => void;
    onOpenAssistant?: () => void;
    onOpenMenu?: () => void;
    showBack?: boolean;
    showSearch?: boolean;
    showThemeToggle?: boolean;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "landing-header",
        "data-variant": variant,
        "data-show-back": String(showBack ?? false),
        "data-show-search": String(showSearch ?? true),
        "data-show-theme-toggle": String(showThemeToggle ?? true),
      },
      variant === "mobile" || showBack === true
        ? React.createElement("button", { type: "button", onClick: onBack }, "back")
        : null,
      React.createElement("button", { type: "button", onClick: onOpenHome }, "home"),
      React.createElement("button", { type: "button", onClick: onOpenSearch }, "search"),
      React.createElement("button", { type: "button", onClick: onOpenAssistant }, "assistant"),
      React.createElement("button", { type: "button", onClick: onOpenMenu }, "menu"),
    ),
}));

vi.mock("@aqui-suena/ui/menu", () => ({
  useMenuAuthActions: ({ push, close }: { push: (path: string) => void; close?: () => void }) => ({
    authenticated: menuSession.authenticated,
    onCreateAccount: () => {
      close?.();
      push("/register");
    },
    onLogin: () => {
      close?.();
      push("/login");
    },
    onSignOut: () => {
      close?.();
      menuSession.signOut();
      push("/");
    },
  }),
  MenuDialog: ({
    onClose,
    onReport,
    onCreateAccount,
    onLogin,
    onSignOut,
    authenticated,
  }: {
    onClose: () => void;
    onReport: () => void;
    onCreateAccount?: () => void;
    onLogin?: () => void;
    onSignOut?: () => void;
    authenticated?: boolean;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "menu-dialog",
        "data-authenticated": String(authenticated ?? false),
      },
      React.createElement("button", { type: "button", onClick: onClose }, "close-menu"),
      React.createElement("button", { type: "button", onClick: onReport }, "report-menu"),
      React.createElement("button", { type: "button", onClick: onCreateAccount }, "business-menu"),
      React.createElement("button", { type: "button", onClick: onLogin }, "login-menu"),
      React.createElement("button", { type: "button", onClick: onSignOut }, "signout-menu"),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  router.canGoBack.mockReset();
  navigation.pathname = "/";
  navigation.params = {};
  menuSession.authenticated = false;
  menuSession.signOut.mockClear();
  vi.mocked(useWindowDimensions).mockReturnValue({
    width: 375,
    height: 812,
    scale: 1,
    fontScale: 1,
  });
  vi.mocked(useSafeAreaInsets).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe("MobileAppHeader", () => {
  it("renders nothing on the landing", () => {
    const { container } = render(<MobileAppHeader />);

    expect(container.firstChild).toBeNull();
  });

  it("renders the mobile header on a phone route and goes back", () => {
    navigation.pathname = "/business/abc";
    router.canGoBack.mockReturnValue(true);

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("mobile");
    fireEvent.click(screen.getByText("back"));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("falls back to home when there is no history", () => {
    navigation.pathname = "/business/abc";
    router.canGoBack.mockReturnValue(false);

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("back"));
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("navigates between registration forms from the header back control", () => {
    router.canGoBack.mockReturnValue(true);

    navigation.pathname = "/owner/register";
    const category = render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("back"));
    expect(router.push).toHaveBeenLastCalledWith("/owner");
    category.unmount();

    navigation.pathname = "/owner/register/subcategory";
    const subcategory = render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("back"));
    expect(router.push).toHaveBeenLastCalledWith("/owner/register");
    subcategory.unmount();

    navigation.pathname = "/owner/register/details";
    navigation.params = { category: "professional", subcategory: "lawyer" };
    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("back"));
    expect(router.push).toHaveBeenLastCalledWith(
      "/owner/register/subcategory?category=professional",
    );
    expect(router.back).not.toHaveBeenCalled();
  });

  it("returns from the plan step to the business details form", () => {
    router.canGoBack.mockReturnValue(true);
    navigation.pathname = "/owner/register/plan";
    navigation.params = { category: "food" };
    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("back"));

    expect(router.push).toHaveBeenLastCalledWith("/owner/register/details?category=food");
    expect(router.back).not.toHaveBeenCalled();
  });

  it("shows the back control on tablet headers for registration and other non-landing views", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 1024,
      height: 768,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/owner/register";
    router.canGoBack.mockReturnValue(true);
    const registration = render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("tablet");
    expect(screen.getByTestId("landing-header").getAttribute("data-show-back")).toBe("true");

    fireEvent.click(screen.getByText("back"));
    expect(router.push).toHaveBeenLastCalledWith("/owner");
    registration.unmount();

    navigation.pathname = "/business/abc";
    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-show-back")).toBe("true");
    expect(screen.getByText("back")).not.toBeNull();
  });

  it("opens search and assistant from the header", () => {
    navigation.pathname = "/business/abc";
    router.canGoBack.mockReturnValue(true);

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("search"));
    fireEvent.click(screen.getByText("assistant"));
    expect(router.push).toHaveBeenNthCalledWith(1, "/search");
    expect(router.push).toHaveBeenNthCalledWith(2, "/assistant");
  });

  it("returns to the landing from the header brand on a phone route", () => {
    navigation.pathname = "/business/abc";
    router.canGoBack.mockReturnValue(true);

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("home"));
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("opens the menu screen from the phone header", () => {
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));

    expect(router.push).toHaveBeenCalledWith("/menu");
  });

  it("returns home from the menu screen on phones", () => {
    navigation.pathname = "/menu";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));

    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("opens the menu dialog on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));

    expect(screen.getByTestId("menu-dialog")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("close-menu"));

    expect(screen.queryByTestId("menu-dialog")).toBeNull();
  });

  it("reports content from the tablet menu", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));
    fireEvent.click(screen.getByText("report-menu"));

    expect(router.push).toHaveBeenCalledWith("/report");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();
  });

  it("opens sign in and registration from the tablet menu", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));
    fireEvent.click(screen.getByText("login-menu"));
    expect(router.push).toHaveBeenCalledWith("/login");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();

    fireEvent.click(screen.getByText("menu"));
    fireEvent.click(screen.getByText("business-menu"));
    expect(router.push).toHaveBeenCalledWith("/register");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();
  });

  it("reflects an authenticated session and signs out from the tablet menu", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    menuSession.authenticated = true;
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    fireEvent.click(screen.getByText("menu"));
    expect(screen.getByTestId("menu-dialog").getAttribute("data-authenticated")).toBe("true");

    fireEvent.click(screen.getByText("signout-menu"));

    expect(menuSession.signOut).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith("/");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();
  });

  it("keeps the shared header on a phone for /search", () => {
    navigation.pathname = "/search";

    render(<MobileAppHeader />);

    const header = screen.getByTestId("landing-header");

    expect(header.getAttribute("data-variant")).toBe("mobile");
    expect(header.getAttribute("data-show-search")).toBe("true");
    expect(header.getAttribute("data-show-theme-toggle")).toBe("true");
  });

  it("keeps the phone header on the assistant route without the theme toggle", () => {
    navigation.pathname = "/assistant";

    render(<MobileAppHeader />);

    const header = screen.getByTestId("landing-header");

    expect(header.getAttribute("data-variant")).toBe("mobile");
    expect(header.getAttribute("data-show-search")).toBe("true");
    expect(header.getAttribute("data-show-theme-toggle")).toBe("false");
  });

  it("hides the search icon from the tablet assistant header", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/assistant";

    render(<MobileAppHeader />);

    const header = screen.getByTestId("landing-header");

    expect(header.getAttribute("data-variant")).toBe("tablet");
    expect(header.getAttribute("data-show-search")).toBe("false");
    expect(header.getAttribute("data-show-theme-toggle")).toBe("true");
  });

  it("keeps the search icon on the tablet product header", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/product/abc";

    render(<MobileAppHeader />);

    const header = screen.getByTestId("landing-header");

    expect(header.getAttribute("data-variant")).toBe("tablet");
    expect(header.getAttribute("data-show-search")).toBe("true");
  });

  it("keeps the phone header on the business products route", () => {
    navigation.pathname = "/business/abc/products";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("mobile");
  });

  it("keeps the phone header on the product route", () => {
    navigation.pathname = "/product/abc";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("mobile");
  });

  it.each(["/business/abc/products", "/product/abc", "/assistant", "/report", "/search"])(
    "adds the designed top margin above the %s header",
    (pathname) => {
      vi.mocked(useSafeAreaInsets).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
      navigation.pathname = pathname;

      render(<MobileAppHeader />);

      expect(screen.getByTestId("header-shell").getAttribute("data-pt")).toBe("32");
    },
  );

  it("keeps the tablet header on the search route", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/search";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("tablet");
  });

  it("keeps the tablet header on the product route", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/product/abc";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("tablet");
  });

  it("uses the web variant on wide screens", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 1280,
      height: 800,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("web");
  });

  it("applies the designed top margin on a wide screen", () => {
    vi.mocked(useSafeAreaInsets).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });

    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });

    navigation.pathname = "/report";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("header-shell").getAttribute("data-pt")).toBe("32");
  });

  it("keeps the tablet header on the assistant route", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/assistant";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("landing-header").getAttribute("data-variant")).toBe("tablet");
    expect(screen.getByTestId("landing-header").getAttribute("data-show-search")).toBe("false");
    expect(screen.getByTestId("landing-header").getAttribute("data-show-theme-toggle")).toBe(
      "true",
    );
  });

  it("adds the designed top margin above the business detail header", () => {
    vi.mocked(useSafeAreaInsets).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("header-shell").getAttribute("data-pt")).toBe("32");
  });

  it("keeps the designed top margin on the tablet business detail", () => {
    vi.mocked(useSafeAreaInsets).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.pathname = "/business/abc";

    render(<MobileAppHeader />);

    expect(screen.getByTestId("header-shell").getAttribute("data-pt")).toBe("32");
  });
});
