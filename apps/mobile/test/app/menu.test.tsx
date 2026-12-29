// @vitest-environment jsdom

import MenuRoute from "@aqui-suena/mobile/app/menu";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));

const menuSession = vi.hoisted(() => ({
  authenticated: false,
  signOut: vi.fn(),
}));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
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
    onMyBusinesses: () => {
      close?.();
      push("/owner");
    },
    onSignOut: () => {
      close?.();
      menuSession.signOut();
      push("/");
    },
  }),
  MenuScreen: ({
    onReport,
    onCreateAccount,
    onLogin,
    onMyBusinesses,
    onSignOut,
    authenticated,
  }: {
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
}));

afterEach(cleanup);

beforeEach(() => {
  router.push.mockClear();
  menuSession.authenticated = false;
  menuSession.signOut.mockClear();
});

describe("MenuRoute", () => {
  it("opens the report content screen from the menu", () => {
    render(<MenuRoute />);

    fireEvent.click(screen.getByTestId("menu-report"));

    expect(router.push).toHaveBeenCalledWith("/report");
  });

  it("opens sign in from the menu", () => {
    render(<MenuRoute />);

    fireEvent.click(screen.getByTestId("menu-login"));

    expect(router.push).toHaveBeenCalledWith("/login");
  });

  it("opens registration from the menu", () => {
    render(<MenuRoute />);

    fireEvent.click(screen.getByTestId("menu-business"));

    expect(router.push).toHaveBeenCalledWith("/register");
  });

  it("opens the owner portal from the signed-in menu", () => {
    menuSession.authenticated = true;
    render(<MenuRoute />);

    fireEvent.click(screen.getByTestId("menu-my-businesses"));

    expect(router.push).toHaveBeenCalledWith("/owner");
  });

  it("renders the signed-in menu and signs out to the landing", () => {
    menuSession.authenticated = true;
    render(<MenuRoute />);

    expect(screen.getByTestId("menu-screen").getAttribute("data-authenticated")).toBe("true");

    fireEvent.click(screen.getByTestId("menu-sign-out"));

    expect(menuSession.signOut).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith("/");
  });
});
