// @vitest-environment jsdom

import Index from "@aqui-suena/mobile/app/index";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ui = vi.hoisted(() => ({
  loadPosition: vi.fn(async (): Promise<"top" | "bottom" | undefined> => undefined),
  savePosition: vi.fn(async (): Promise<void> => {}),
}));

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui", () => ({
  PlayerLanding: ({
    initialPosition,
    onPositionChange,
    onOpenSearch,
    onOpenAssistant,
    onOpenMenu,
    onSelectBusiness,
  }: {
    initialPosition?: string;
    onPositionChange?: (next: string) => void;
    onOpenSearch?: () => void;
    onOpenAssistant?: () => void;
    onOpenMenu?: () => void;
    onSelectBusiness?: (id: string) => void;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": "player-landing",
        "data-initial": String(initialPosition),
        onClick: () => onPositionChange?.("top"),
      },
      React.createElement(
        "button",
        { type: "button", "data-testid": "open-search", onClick: onOpenSearch },
        "search",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "open-assistant",
          onClick: onOpenAssistant,
        },
        "assistant",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "open-menu",
          onClick: onOpenMenu,
        },
        "menu",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "open-business",
          onClick: () => onSelectBusiness?.("abc"),
        },
        "business",
      ),
    ),
}));

vi.mock("@aqui-suena/ui/menu", async () => {
  const React = await import("react");

  return {
    useMenuController: ({
      isOverlay,
      pathname,
      onNavigate,
    }: {
      isOverlay: boolean;
      pathname: string;
      onNavigate: (path: string) => void;
    }) => {
      const [open, setOpen] = React.useState(false);

      return {
        open,
        toggle: () => {
          if (isOverlay) {
            setOpen((current) => !current);

            return;
          }

          onNavigate(pathname === "/menu" ? "/" : "/menu");
        },
        close: () => setOpen(false),
      };
    },
    createMenuAuthActions: ({
      push,
      close,
    }: {
      push: (path: string) => void;
      close?: () => void;
    }) => ({
      onCreateAccount: () => {
        close?.();
        push("/register");
      },
      onLogin: () => {
        close?.();
        push("/login");
      },
    }),
    MenuDialog: ({
      onClose,
      onReport,
      onCreateAccount,
      onLogin,
    }: {
      onClose: () => void;
      onReport: () => void;
      onCreateAccount?: () => void;
      onLogin?: () => void;
    }) =>
      React.createElement(
        "div",
        { "data-testid": "menu-dialog" },
        React.createElement("button", { type: "button", onClick: onClose }, "close-menu"),
        React.createElement("button", { type: "button", onClick: onReport }, "report-menu"),
        React.createElement(
          "button",
          { type: "button", onClick: onCreateAccount },
          "business-menu",
        ),
        React.createElement("button", { type: "button", onClick: onLogin }, "login-menu"),
      ),
  };
});

vi.mock("@aqui-suena/ui/state", () => ({
  loadPersistedPlayerCardPositionAsync: ui.loadPosition,
  savePersistedPlayerCardPositionAsync: ui.savePosition,
}));

afterEach(cleanup);
afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.useFakeTimers();
  ui.loadPosition.mockResolvedValue(undefined);
  router.push.mockClear();
  vi.mocked(useWindowDimensions).mockReturnValue({
    width: 375,
    height: 812,
    scale: 1,
    fontScale: 1,
  });
});

describe("Index", () => {
  it("shows the boot splash until the two-second boot timer completes", async () => {
    render(<Index />);

    expect(screen.getByTestId("player-landing")).toBeTruthy();
    expect(screen.getByLabelText("Cargando Aquí Suena")).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.queryByLabelText("Cargando Aquí Suena")).toBeNull();
  });

  it("restores the persisted player-card position", async () => {
    ui.loadPosition.mockResolvedValueOnce("top");

    render(<Index />);
    await act(async () => {});

    expect(screen.getByTestId("player-landing").dataset.initial).toBe("top");
  });

  it("keeps the default position when restoring storage fails", async () => {
    ui.loadPosition.mockRejectedValueOnce(new Error("denied"));

    render(<Index />);
    await act(async () => {});

    expect(screen.getByTestId("player-landing").dataset.initial).toBe("undefined");
  });

  it("persists a manual position change", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("player-landing"));

    expect(ui.savePosition).toHaveBeenCalledWith(expect.anything(), "top");
  });

  it("opens the search screen from the landing", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-search"));

    expect(router.push).toHaveBeenCalledWith("/search");
  });

  it("opens the assistant screen from the landing", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-assistant"));

    expect(router.push).toHaveBeenCalledWith("/assistant");
  });

  it("opens a selected business from the landing", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-business"));

    expect(router.push).toHaveBeenCalledWith("/business/abc");
  });

  it("opens the menu screen from the landing on phones", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-menu"));

    expect(router.push).toHaveBeenCalledWith("/menu");
  });

  it("opens the menu overlay from the landing on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-menu"));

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
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-menu"));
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
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-menu"));
    fireEvent.click(screen.getByText("login-menu"));
    expect(router.push).toHaveBeenCalledWith("/login");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();

    fireEvent.click(screen.getByTestId("open-menu"));
    fireEvent.click(screen.getByText("business-menu"));
    expect(router.push).toHaveBeenCalledWith("/register");
    expect(screen.queryByTestId("menu-dialog")).toBeNull();
  });
});
