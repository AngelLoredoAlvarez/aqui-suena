// @vitest-environment jsdom

import type { SupportChatResult } from "@aqui-suena/api/client";
import type { SupportCredentialStore } from "@aqui-suena/ui/support-chat/credential-store";
import {
  type SupportChatHistoryLoader,
  type SupportChatSend,
  useSupportChat,
} from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const CREDENTIAL = { id: "conv-1", token: "a".repeat(32) };
const NEXT_CREDENTIAL = { id: "conv-2", token: "b".repeat(32) };

function store(initial: typeof CREDENTIAL | null = CREDENTIAL) {
  let value = initial;

  return {
    load: vi.fn(async () => value),
    save: vi.fn(async (credential: typeof CREDENTIAL) => {
      value = credential;
    }),
    clear: vi.fn(async () => {
      value = null;
    }),
    current: () => value,
  } satisfies SupportCredentialStore & { current: () => typeof CREDENTIAL | null };
}

function reply(overrides: Partial<SupportChatResult> = {}): SupportChatResult {
  return { reply: "respuesta", fallback: false, links: [], ...overrides };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

function render(
  options: {
    send?: SupportChatSend;
    credentials?: SupportCredentialStore;
    loadHistory?: SupportChatHistoryLoader;
  } = {},
) {
  return renderHook(() =>
    useSupportChat({
      send: options.send ?? vi.fn(async () => reply()),
      greeting: "Hola, soy el asistente.",
      locale: "es",
      ...(options.credentials === undefined ? {} : { credentials: options.credentials }),
      ...(options.loadHistory === undefined ? {} : { loadHistory: options.loadHistory }),
    }),
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useSupportChat conversation context", () => {
  it("restores the stored text history after the greeting", async () => {
    const credentials = store();

    const loadHistory = vi.fn(async () => ({
      messages: [
        {
          id: "h1",
          role: "user" as const,
          content: "Busco tacos",
          links: [],
          createdAt: "2026-12-06T11:59:00.000Z",
        },
        {
          id: "h2",
          role: "assistant" as const,
          content: "Encontré Taquería Casa Rosa.",
          links: [
            {
              kind: "business" as const,
              businessId: "biz-1",
              label: "Taquería Casa Rosa",
              channel: "organic" as const,
            },
          ],
          createdAt: "2026-12-06T12:00:00.000Z",
        },
      ],
    }));

    const { result } = render({ credentials, loadHistory });

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(3);
    });

    expect(result.current.restoring).toBe(false);
    expect(result.current.messages[1]).toMatchObject({
      role: "user",
      text: "Busco tacos",
      createdAt: "2026-12-06T11:59:00.000Z",
    });
    expect(result.current.messages[2]).toMatchObject({
      role: "assistant",
      text: "Encontré Taquería Casa Rosa.",
      createdAt: "2026-12-06T12:00:00.000Z",
    });
    expect(loadHistory).toHaveBeenCalledWith({
      conversationId: CREDENTIAL.id,
      conversationToken: CREDENTIAL.token,
    });
  });

  it("keeps the greeting and skips history without a stored credential", async () => {
    const loadHistory = vi.fn(async () => ({ messages: [] }));
    const { result } = render({ credentials: store(null), loadHistory });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    expect(result.current.messages).toHaveLength(1);
    expect(loadHistory).not.toHaveBeenCalled();
  });

  it("clears an expired credential when history answers 404", async () => {
    const credentials = store();

    const loadHistory = vi.fn(async () => {
      throw new Error("HTTP 404");
    });

    const { result } = render({ credentials, loadHistory });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    expect(credentials.clear).toHaveBeenCalledTimes(1);
    expect(result.current.messages).toHaveLength(1);
  });

  it("keeps the credential when the history request fails without a 404", async () => {
    const credentials = store();

    const loadHistory = vi.fn(async () => {
      throw new Error("HTTP 503");
    });

    const { result } = render({ credentials, loadHistory });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    expect(credentials.clear).not.toHaveBeenCalled();
  });

  it("sends the credential and persists the returned conversation", async () => {
    const credentials = store();
    const send = vi.fn(async () => reply({ conversation: NEXT_CREDENTIAL }));
    const { result } = render({ credentials, send, loadHistory: async () => ({ messages: [] }) });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(send).toHaveBeenCalledWith({
      message: "hola",
      locale: "es",
      conversationId: CREDENTIAL.id,
      conversationToken: CREDENTIAL.token,
    });
    expect(credentials.save).toHaveBeenCalledWith(NEXT_CREDENTIAL);
  });

  it("clears an expired credential and retries the turn stateless once", async () => {
    const credentials = store();

    const send = vi
      .fn<SupportChatSend>()
      .mockRejectedValueOnce(new Error("HTTP 404"))
      .mockResolvedValueOnce(reply({ conversation: NEXT_CREDENTIAL }));

    const { result } = render({ credentials, send, loadHistory: async () => ({ messages: [] }) });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(credentials.clear).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenNthCalledWith(1, {
      message: "hola",
      locale: "es",
      conversationId: CREDENTIAL.id,
      conversationToken: CREDENTIAL.token,
    });
    expect(send).toHaveBeenNthCalledWith(2, { message: "hola", locale: "es" });
    expect(credentials.save).toHaveBeenCalledWith(NEXT_CREDENTIAL);
    expect(result.current.error).toBe(false);
    expect(result.current.messages.at(-1)).toMatchObject({ role: "assistant", text: "respuesta" });
  });

  it("clears a conversation at the message limit and starts a fresh one", async () => {
    const credentials = store();

    const send = vi
      .fn<SupportChatSend>()
      .mockRejectedValueOnce(new Error("HTTP 429: Conversation message limit reached"))
      .mockResolvedValueOnce(reply({ conversation: NEXT_CREDENTIAL }));

    const { result } = render({ credentials, send, loadHistory: async () => ({ messages: [] }) });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(credentials.clear).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenNthCalledWith(2, { message: "hola", locale: "es" });
    expect(credentials.save).toHaveBeenCalledWith(NEXT_CREDENTIAL);
    expect(result.current.error).toBe(false);
  });

  it("keeps the credential when a global 429 arrives without the conversation limit message", async () => {
    const credentials = store();

    const send = vi.fn(async () => {
      throw new Error("HTTP 429");
    });

    const { result } = render({ credentials, send, loadHistory: async () => ({ messages: [] }) });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(credentials.clear).not.toHaveBeenCalled();
    expect(result.current.error).toBe(true);
  });

  it("waits for the history restore before sending and keeps the order", async () => {
    const credentials = store();

    const history = deferred<{
      messages: {
        id: string;
        role: "user";
        content: string;
        links: [];
        createdAt: string;
      }[];
    }>();

    const loadHistory = vi.fn(() => history.promise);
    const send = vi.fn(async () => reply());
    const { result } = render({ credentials, send, loadHistory });

    await waitFor(() => {
      expect(loadHistory).toHaveBeenCalled();
    });

    let sending: Promise<void> = Promise.resolve();

    act(() => {
      sending = result.current.sendMessage("mensaje nuevo");
    });

    expect(send).not.toHaveBeenCalled();

    await act(async () => {
      history.resolve({
        messages: [
          {
            id: "h1",
            role: "user",
            content: "mensaje viejo",
            links: [],
            createdAt: "2026-12-06T11:59:00.000Z",
          },
        ],
      });
      await sending;
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(result.current.messages.map((message) => message.text)).toEqual([
      "Hola, soy el asistente.",
      "mensaje viejo",
      "mensaje nuevo",
      "respuesta",
    ]);
  });

  it("saves the returned conversation expiry", async () => {
    const credentials = store();

    const send = vi.fn(async () =>
      reply({
        conversation: {
          id: "conv-2",
          token: "b".repeat(32),
          expiresAt: "2026-12-07T12:00:00.000Z",
        },
      }),
    );

    const { result } = render({ credentials, send, loadHistory: async () => ({ messages: [] }) });

    await waitFor(() => {
      expect(result.current.restoring).toBe(false);
    });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(credentials.save).toHaveBeenCalledWith({
      id: "conv-2",
      token: "b".repeat(32),
      expiresAt: "2026-12-07T12:00:00.000Z",
    });
  });

  it("keeps the stateless request when no credential store is provided", async () => {
    const send = vi.fn(async () => reply());
    const { result } = render({ send });

    await act(async () => {
      await result.current.sendMessage("hola");
    });

    expect(send).toHaveBeenCalledWith({ message: "hola", locale: "es" });
    expect(result.current.messages.at(-1)).toMatchObject({ role: "assistant", text: "respuesta" });
  });

  it("stamps messages when sent and when the assistant responds", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T17:45:00.000Z"));
    const pending = deferred<SupportChatResult>();
    const send = vi.fn(() => pending.promise);
    const { result } = render({ send });

    expect(result.current.messages[0]).toMatchObject({
      id: "greeting",
      createdAt: "2026-12-15T17:45:00.000Z",
    });

    let sending: Promise<void> = Promise.resolve();

    act(() => {
      sending = result.current.sendMessage("hola");
    });

    expect(result.current.messages.at(-1)).toMatchObject({
      role: "user",
      text: "hola",
      createdAt: "2026-12-15T17:45:00.000Z",
    });

    vi.setSystemTime(new Date("2026-12-15T17:45:05.000Z"));

    await act(async () => {
      pending.resolve(reply());
      await sending;
    });

    expect(result.current.messages.at(-1)).toMatchObject({
      role: "assistant",
      text: "respuesta",
      createdAt: "2026-12-15T17:45:05.000Z",
    });
  });

  it("keeps low-confidence suggestions on the assistant message", async () => {
    const suggestions = [
      {
        kind: "corrected_query" as const,
        label: '¿Quisiste decir "chocolate"?',
        query: "postres de chocolate",
      },
      { kind: "category" as const, label: "Buscar postres", query: "postres" },
    ];

    const send = vi.fn(async () =>
      reply({
        reply: "No encontré negocios que vendan postres de chocolatte.",
        fallback: true,
        suggestions,
      }),
    );

    const { result } = render({ send });

    await act(async () => {
      await result.current.sendMessage("postres de chocolatte");
    });

    expect(result.current.messages.at(-1)).toMatchObject({
      role: "assistant",
      suggestions,
    });
  });
});
