// @vitest-environment jsdom

import AssistantScreen from "@aqui-suena/mobile/app/assistant";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { Keyboard, useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const emitKeyboard = (event: string): void => {
  (Keyboard as unknown as { emit: (name: string) => void }).emit(event);
};

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));
const clicks = vi.hoisted(() => ({ record: vi.fn(async () => {}) }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/api/client/support-chat", () => ({
  recordSupportLinkClick: clicks.record,
  sendSupportChat: vi.fn(),
  fetchSupportHistory: vi.fn(),
}));

vi.mock("@aqui-suena/mobile/lib/support-image", () => ({
  pickSupportImage: vi.fn(),
}));

vi.mock("@aqui-suena/ui/ads-carousel", () => ({
  useAdsCarousel: () => ({ data: [], isPending: false }),
}));

vi.mock("tamagui", () => ({
  XStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
  YStack: ({ children, pb, minH }: { children?: React.ReactNode; pb?: number; minH?: number }) =>
    React.createElement("div", { "data-pb": pb, "data-minh": minH }, children),
}));

const chat = vi.hoisted(() => ({
  messages: [],
  pending: false,
  restoring: false,
  error: false,
  sendMessage: vi.fn(async () => {}),
}));

vi.mock("@aqui-suena/ui", () => ({
  createAsyncSupportCredentialStore: () => ({
    load: async () => null,
    save: async () => {},
    clear: async () => {},
  }),
  useSupportChat: () => chat,
  useLocale: () => ({ dictionary: { assistantGreeting: "Hola" }, locale: "es" }),
  SupportChatScreen: ({
    onClose,
    onOpenLink,
    onSelectBusiness,
  }: {
    onClose?: () => void;
    onOpenLink?: (link: Record<string, unknown>) => void;
    onSelectBusiness?: (id: string) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "phone-chat-screen" },
      React.createElement("button", { type: "button", onClick: onClose }, "close"),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onOpenLink?.({
              kind: "product",
              businessId: "b1",
              productId: "p1",
              channel: "chat",
            }),
        },
        "product",
      ),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onOpenLink?.({
              kind: "flyer",
              businessId: "b1",
              flyerId: "f1",
              mediaId: "m1",
              channel: "chat",
            }),
        },
        "flyer",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onSelectBusiness?.("b1") },
        "business",
      ),
    ),
  SupportChatPanel: ({
    onClose,
    onOpenLink,
  }: {
    onClose?: () => void;
    onOpenLink?: (link: Record<string, unknown>) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "tablet-chat-panel" },
      React.createElement("button", { type: "button", onClick: onClose }, "tablet-close"),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            onOpenLink?.({
              kind: "product",
              businessId: "b1",
              productId: "p1",
              channel: "chat",
            }),
        },
        "tablet-product",
      ),
    ),
  LandingSidebar: () => React.createElement("div", { "data-testid": "tablet-sidebar" }),
  PersistentPlayer: () => React.createElement("div", null, "player"),
  PlayerDockLayout: ({
    children,
    player,
  }: {
    children?: React.ReactNode;
    player?: React.ReactNode;
  }) => React.createElement("div", null, children, player),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  clicks.record.mockClear();
  (
    useWindowDimensions as unknown as {
      mockReturnValue: (value: {
        width: number;
        height: number;
        scale: number;
        fontScale: number;
      }) => void;
    }
  ).mockReturnValue({ width: 375, height: 812, scale: 1, fontScale: 1 });
});

describe("AssistantScreen", () => {
  it("keeps the phone layout with the search above the chat", () => {
    render(<AssistantScreen />);

    expect(screen.getByTestId("phone-chat-screen")).toBeTruthy();
    expect(screen.queryByTestId("tablet-sidebar")).toBeNull();
    expect(screen.queryByTestId("tablet-chat-panel")).toBeNull();
  });

  it("uses the tablet layout with the business sidebar and the chat panel", () => {
    (
      useWindowDimensions as unknown as {
        mockReturnValue: (value: {
          width: number;
          height: number;
          scale: number;
          fontScale: number;
        }) => void;
      }
    ).mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });

    render(<AssistantScreen />);

    expect(screen.getByTestId("tablet-sidebar")).toBeTruthy();
    expect(screen.getByTestId("tablet-chat-panel")).toBeTruthy();
    expect(screen.queryByTestId("phone-chat-screen")).toBeNull();

    fireEvent.click(screen.getByText("tablet-close"));
    expect(router.back).toHaveBeenCalled();

    fireEvent.click(screen.getByText("tablet-product"));
    expect(router.push).toHaveBeenCalledWith("/product/p1");
  });

  it("wraps the screen in a keyboard-avoiding view", () => {
    render(<AssistantScreen />);

    const wrapper = screen.getByTestId("assistant-keyboard-avoiding");

    expect(wrapper.getAttribute("data-behavior")).toBe("padding");
    expect(wrapper.getAttribute("data-enabled")).toBe("true");
    expect(wrapper.getAttribute("data-keyboard-vertical-offset")).toBe("0");

    const safeArea = wrapper.querySelector("[data-pb]");

    expect(safeArea?.getAttribute("data-minh")).toBe("0");
  });

  it("collapses the bottom safe-area padding while the keyboard is visible", () => {
    render(<AssistantScreen />);

    const safeArea = screen.getByTestId("assistant-keyboard-avoiding").querySelector("[data-pb]");

    expect(safeArea?.getAttribute("data-pb")).toBe("16");

    act(() => emitKeyboard("keyboardWillShow"));

    expect(safeArea?.getAttribute("data-pb")).toBe("0");

    act(() => emitKeyboard("keyboardWillHide"));

    expect(safeArea?.getAttribute("data-pb")).toBe("16");
  });

  it("closes the chat", () => {
    render(<AssistantScreen />);

    fireEvent.click(screen.getByText("close"));

    expect(router.back).toHaveBeenCalled();
  });

  it("opens a product link and records the click", () => {
    render(<AssistantScreen />);

    fireEvent.click(screen.getByText("product"));

    expect(clicks.record).toHaveBeenCalledWith({
      businessId: "b1",
      channel: "chat",
    });
    expect(router.push).toHaveBeenCalledWith("/product/p1");
  });

  it("opens a flyer link in the business detail and records the click", () => {
    render(<AssistantScreen />);

    fireEvent.click(screen.getByText("flyer"));

    expect(clicks.record).toHaveBeenCalledWith({
      businessId: "b1",
      channel: "chat",
      mediaId: "m1",
    });
    expect(router.push).toHaveBeenCalledWith("/business/b1?flyer=f1");
  });

  it("opens a business from the chat", () => {
    render(<AssistantScreen />);

    fireEvent.click(screen.getByText("business"));

    expect(router.push).toHaveBeenCalledWith("/business/b1");
  });
});
