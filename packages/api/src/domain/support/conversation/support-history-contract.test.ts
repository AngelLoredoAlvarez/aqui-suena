import {
  supportChatInput,
  supportChatOutput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import {
  supportHistoryInput,
  supportHistoryOutput,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import * as v from "valibot";
import { describe, expect, it } from "vitest";

describe("supportChatInput", () => {
  it("accepts the legacy stateless shape", () => {
    expect(v.parse(supportChatInput, { message: "hola" })).toEqual({
      message: "hola",
      locale: "es",
    });
  });

  it("accepts conversation credentials on later turns", () => {
    expect(
      v.parse(supportChatInput, {
        message: "¿Y los que están a domicilio?",
        conversationId: "conv-1",
        conversationToken: "a".repeat(32),
      }),
    ).toMatchObject({ conversationId: "conv-1", conversationToken: "a".repeat(32) });
  });

  it("rejects an empty conversation id and a short token", () => {
    expect(() => v.parse(supportChatInput, { message: "hola", conversationId: "" })).toThrow();
    expect(() =>
      v.parse(supportChatInput, { message: "hola", conversationToken: "short" }),
    ).toThrow();
  });
});

describe("supportChatOutput", () => {
  it("accepts a stateless answer", () => {
    expect(v.parse(supportChatOutput, { reply: "ok", fallback: false, links: [] })).toEqual({
      reply: "ok",
      fallback: false,
      links: [],
    });
  });

  it("accepts the conversation credentials", () => {
    expect(
      v.parse(supportChatOutput, {
        reply: "ok",
        fallback: false,
        links: [],
        conversation: {
          id: "conv-1",
          token: "a".repeat(32),
          expiresAt: "2026-12-07T12:00:00.000Z",
        },
      }),
    ).toMatchObject({
      conversation: {
        id: "conv-1",
        token: "a".repeat(32),
        expiresAt: "2026-12-07T12:00:00.000Z",
      },
    });
  });

  it("accepts bounded low-confidence suggestions and rejects invalid ones", () => {
    const suggestions = [
      {
        kind: "corrected_query",
        label: 'Did you mean "hotcakes"?',
        query: "hotcakes",
      },
      { kind: "category", label: "Search desserts", query: "desserts" },
    ];

    expect(
      v.parse(supportChatOutput, { reply: "ok", fallback: false, links: [], suggestions }),
    ).toEqual({ reply: "ok", fallback: false, links: [], suggestions });
    expect(() =>
      v.parse(supportChatOutput, {
        reply: "ok",
        fallback: false,
        links: [],
        suggestions: [{ kind: "business", label: "x", query: "x" }],
      }),
    ).toThrow();
    expect(() =>
      v.parse(supportChatOutput, {
        reply: "ok",
        fallback: false,
        links: [],
        suggestions: [{ kind: "product", label: "x".repeat(81), query: "x" }],
      }),
    ).toThrow();
    expect(() =>
      v.parse(supportChatOutput, {
        reply: "ok",
        fallback: false,
        links: [],
        suggestions: Array.from({ length: 5 }, (_, index) => ({
          kind: "product",
          label: `item ${index}`,
          query: `item ${index}`,
        })),
      }),
    ).toThrow();
  });
});

describe("supportHistory contract", () => {
  it("requires a conversation id and token and bounds the limit", () => {
    expect(() => v.parse(supportHistoryInput, {})).toThrow();
    expect(() => v.parse(supportHistoryInput, { conversationId: "conv-1", limit: 500 })).toThrow();
    expect(
      v.parse(supportHistoryInput, { conversationId: "conv-1", conversationToken: "t".repeat(32) }),
    ).toMatchObject({ conversationId: "conv-1" });
  });

  it("parses the restored text history", () => {
    expect(
      v.parse(supportHistoryOutput, {
        messages: [
          {
            id: "m1",
            role: "assistant",
            content: "Encontré Taquería Casa Rosa.",
            links: [],
            createdAt: "2026-12-06T12:00:00.000Z",
          },
        ],
      }),
    ).toMatchObject({ messages: [{ role: "assistant" }] });
  });
});
