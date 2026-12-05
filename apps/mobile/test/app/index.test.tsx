// @vitest-environment jsdom

import Index from "@aqui-suena/mobile/app/index";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ui = vi.hoisted(() => ({
  loadPosition: vi.fn(async (): Promise<"top" | "bottom" | undefined> => undefined),
  savePosition: vi.fn(async (): Promise<void> => {}),
}));

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui", () => ({
  reportContentRoute: ({ targetType, targetId }: { targetType: string; targetId: string }) =>
    `/report?targetType=${targetType}&targetId=${targetId}`,
  PlayerLanding: ({
    initialPosition,
    onPositionChange,
    onOpenSearch,
    onOpenAssistant,
    onSelectBusiness,
    onOpenReport,
  }: {
    initialPosition?: string;
    onPositionChange?: (next: string) => void;
    onOpenSearch?: () => void;
    onOpenAssistant?: () => void;
    onSelectBusiness?: (id: string) => void;
    onOpenReport?: (id: string | null) => void;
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
          "data-testid": "open-business",
          onClick: () => onSelectBusiness?.("abc"),
        },
        "business",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "open-report",
          onClick: () => onOpenReport?.("abc"),
        },
        "report",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "open-report-global",
          onClick: () => onOpenReport?.(null),
        },
        "report-global",
      ),
    ),
}));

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

  it("opens the report screen for the selected business", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-report"));

    expect(router.push).toHaveBeenCalledWith("/report?targetType=business&targetId=abc");
  });

  it("opens the report screen without a target", () => {
    render(<Index />);

    fireEvent.click(screen.getByTestId("open-report-global"));

    expect(router.push).toHaveBeenCalledWith("/report");
  });
});
