// @vitest-environment jsdom

import AssistantScreen from "@aqui-suena/mobile/app/assistant";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));
const clicks = vi.hoisted(() => ({ record: vi.fn(async () => {}) }));

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/api/client", () => ({
  recordSupportLinkClick: clicks.record,
}));

vi.mock("@aqui-suena/mobile/lib/support-image", () => ({
  pickSupportImage: vi.fn(),
}));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  createAsyncSupportCredentialStore: () => ({
    load: async () => null,
    save: async () => {},
    clear: async () => {},
  }),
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
      null,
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
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  clicks.record.mockClear();
});

describe("AssistantScreen", () => {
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

  it("opens a flyer link with its media id and records the click", () => {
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
