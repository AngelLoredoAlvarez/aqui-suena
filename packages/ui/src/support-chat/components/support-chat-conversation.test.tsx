// @vitest-environment jsdom

import { SupportChatConversation } from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import type {
  ChatMessage,
  ChatSuggestion,
  SupportChatController,
} from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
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
  messages: [
    {
      id: "a1",
      role: "assistant",
      text: "Hola",
      links: [],
      hasImage: false,
      createdAt: "2026-12-15T17:45:00.000Z",
    },
  ],
  pending: false,
  restoring: false,
  error: false,
  sendMessage: vi.fn(async () => {}),
};

const suggestions: readonly ChatSuggestion[] = [
  {
    kind: "corrected_query",
    label: '¿Quisiste decir "chocolate"?',
    query: "postres de chocolate",
  },
  { kind: "category", label: "Buscar postres", query: "postres" },
];

function message(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: "a1",
    role: "assistant",
    text: "Hola",
    links: [],
    hasImage: false,
    createdAt: "2026-12-15T17:45:00.000Z",
    ...overrides,
  };
}

function controller(
  messages: readonly ChatMessage[],
  overrides: Partial<SupportChatController> = {},
): SupportChatController {
  return {
    messages,
    pending: false,
    restoring: false,
    error: false,
    sendMessage: vi.fn(async () => {}),
    ...overrides,
  };
}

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

  it("shows message skeletons while the stored history is restoring", () => {
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller([message({ id: "a1", text: "Historial" })], { restoring: true })}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("support-chat-messages-skeleton")).toBeTruthy();
    expect(screen.queryByText("Historial")).toBeNull();
  });

  it.each([
    ["es", "Pensando…"],
    ["en", "Thinking…"],
  ] as const)(
    "shows the localized thinking message in the pending reply bubble (%s)",
    (locale, label) => {
      renderWithProviders(
        <SupportChatConversation
          variant="screen"
          onOpenLink={vi.fn()}
          chat={controller([], { pending: true })}
        />,
        { locale },
      );

      const pending = screen.getByTestId("support-chat-pending");

      expect(pending.getAttribute("aria-label")).toBe(label);
      expect(pending.textContent).toContain(label);
      expect(pending.querySelectorAll('[data-testid="skeleton"]').length).toBe(0);
    },
  );

  it.each(["es", "en"] as const)(
    "renders a localized date and time label below each message in %s",
    (locale) => {
      const userDate = new Date(2026, 11, 15, 17, 45);
      const assistantDate = new Date(2026, 11, 15, 17, 46);
      const expected = {
        es: { user: "15 dic 2026, 5:45 p.m.", assistant: "15 dic 2026, 5:46 p.m." },
        en: { user: "Dec 15, 2026, 5:45 PM", assistant: "Dec 15, 2026, 5:46 PM" },
      }[locale];

      renderWithProviders(
        <SupportChatConversation
          variant="screen"
          onOpenLink={vi.fn()}
          chat={controller([
            message({
              id: "user-1",
              role: "user",
              text: "Hola",
              createdAt: userDate.toISOString(),
            }),
            message({
              id: "assistant-2",
              text: "Respuesta",
              createdAt: assistantDate.toISOString(),
            }),
          ])}
        />,
        { locale },
      );

      const userBubble = screen.getByTestId("support-chat-message-user-1");
      const userTimestamp = screen.getByTestId("support-chat-message-timestamp-user-1");
      const assistantBubble = screen.getByTestId("support-chat-message-assistant-2");
      const assistantTimestamp = screen.getByTestId("support-chat-message-timestamp-assistant-2");

      expect(userTimestamp.textContent).toBe(expected.user);
      expect(assistantTimestamp.textContent).toBe(expected.assistant);
      expect(
        userBubble.compareDocumentPosition(userTimestamp) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        assistantBubble.compareDocumentPosition(assistantTimestamp) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    },
  );

  it("renders suggestions under the latest assistant message and sends the selected query", () => {
    const sendMessage = vi.fn(async () => {});
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller(
          [
            message({ id: "user-1", role: "user", text: "postres de chocolatte" }),
            message({
              id: "assistant-2",
              text: "No encontré negocios que vendan postres de chocolatte.",
              suggestions,
            }),
          ],
          { sendMessage },
        )}
      />,
      { locale: "es" },
    );

    const group = screen.getByTestId("support-chat-reply-suggestions");

    expect(group.getAttribute("aria-label")).toBe("Sugerencias");
    expect(screen.getByTestId("support-chat-reply-suggestion-0").textContent).toBe(
      '¿Quisiste decir "chocolate"?',
    );
    expect(screen.getByTestId("support-chat-reply-suggestion-1").textContent).toBe(
      "Buscar postres",
    );

    fireEvent.click(screen.getByTestId("support-chat-reply-suggestion-0"));
    expect(sendMessage).toHaveBeenCalledWith("postres de chocolate");

    fireEvent.click(screen.getByTestId("support-chat-reply-suggestion-1"));
    expect(sendMessage).toHaveBeenCalledWith("postres");
  });

  it("uses the localized accessible group label", () => {
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller([message({ suggestions })])}
      />,
      { locale: "en" },
    );

    expect(screen.getByTestId("support-chat-reply-suggestions").getAttribute("aria-label")).toBe(
      "Suggestions",
    );
  });

  it("shows only the suggestions attached to the latest assistant message", () => {
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller([
          message({
            id: "assistant-1",
            text: "Respuesta anterior",
            suggestions: [
              {
                kind: "corrected_query",
                label: "Sugerencia anterior",
                query: "anterior",
              },
            ],
          }),
          message({ id: "user-2", role: "user", text: "Otra pregunta" }),
          message({
            id: "assistant-3",
            text: "Respuesta nueva",
            suggestions,
          }),
        ])}
      />,
      { locale: "es" },
    );

    expect(screen.queryByText("Sugerencia anterior")).toBeNull();
    expect(screen.getByText('¿Quisiste decir "chocolate"?')).toBeTruthy();
  });

  it("hides suggestions once the next user turn starts", () => {
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller(
          [
            message({ id: "assistant-1", suggestions }),
            message({ id: "user-2", role: "user", text: "postres" }),
          ],
          { pending: true },
        )}
      />,
      { locale: "es" },
    );

    expect(screen.queryByTestId("support-chat-reply-suggestions")).toBeNull();
  });

  it("disables the suggestion chips while a response is pending", () => {
    const sendMessage = vi.fn(async () => {});
    renderWithProviders(
      <SupportChatConversation
        variant="screen"
        onOpenLink={vi.fn()}
        chat={controller([message({ suggestions })], { pending: true, sendMessage })}
      />,
      { locale: "es" },
    );

    const first = screen.getByTestId("support-chat-reply-suggestion-0");

    expect(first.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(first);
    expect(sendMessage).not.toHaveBeenCalled();
  });
});
