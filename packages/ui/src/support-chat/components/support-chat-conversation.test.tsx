// @vitest-environment jsdom

import { SupportChatConversation } from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import type { SupportChatController } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();
  const React = await import("react");

  const MockScrollView = React.forwardRef(function MockScrollView(
    {
      children,
      testID,
      keyboardShouldPersistTaps,
    }: {
      children?: import("react").ReactNode;
      testID?: string;
      keyboardShouldPersistTaps?: string;
    },
    ref: import("react").ForwardedRef<HTMLDivElement>,
  ) {
    return React.createElement(
      "div",
      {
        ref,
        "data-testid": testID,
        "data-keyboard-should-persist-taps": keyboardShouldPersistTaps,
      },
      children,
    );
  });

  return { ...actual, ScrollView: MockScrollView };
});

afterEach(cleanup);

const chat: SupportChatController = {
  messages: [{ id: "a1", role: "assistant", text: "Hola", links: [], hasImage: false }],
  pending: false,
  restoring: false,
  error: false,
  sendMessage: vi.fn(async () => {}),
};

describe("SupportChatConversation", () => {
  it("keeps taps enabled on the chat scroll while the keyboard is open", () => {
    renderWithProviders(
      <SupportChatConversation variant="screen" onOpenLink={vi.fn()} chat={chat} />,
      { locale: "es" },
    );

    const scroll = screen.getByTestId("support-chat-scroll");

    expect(scroll.getAttribute("data-keyboard-should-persist-taps")).toBe("handled");
    expect(screen.getByText("Asistente")).toBeTruthy();
    expect(screen.queryByTestId("landing-theme")).toBeNull();
  });
});
