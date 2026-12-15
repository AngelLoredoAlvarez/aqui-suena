import type { AssistantMetricEvent } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import { IMAGE_QUERY_REPLIES } from "@aqui-suena/api/domain/support/media/image-query-replies";
import type { DescribeMediaImageResult } from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import {
  createSupportRouter,
  MAX_LISTENER_IMAGE_BYTES,
} from "@aqui-suena/api/server/routers/support";
import { describe, expect, it } from "vitest";

const OWNER = { user: { id: "u1", accountId: "acc-1" } };

type ListenerImage = { readonly bytes: Uint8Array; readonly mime: string };

function imageAnswerer(reply = "Coincidencia visual: Taquería Casa Rosa") {
  const calls: { image: ListenerImage; locale: string; ipHash?: string }[] = [];

  return {
    calls,
    async execute(input: { image: ListenerImage; locale: string; ipHash?: string }) {
      calls.push(input);

      return { reply, fallback: false, links: [] };
    },
  };
}

function describer(result: DescribeMediaImageResult) {
  const calls: { accountId: string; mediaId: string }[] = [];

  return {
    calls,
    async execute(input: { accountId: string; mediaId: string }) {
      calls.push(input);

      return result;
    },
  };
}

function flags(mediaContext: boolean, supportAssistant = true, supportConversations = false) {
  return {
    async isEnabled(key: string) {
      if (key === "mediaContext") {
        return mediaContext;
      }

      if (key === "supportConversations") {
        return supportConversations;
      }

      return supportAssistant;
    },
  };
}

function answerer(reply: string) {
  const calls: {
    message: string;
    locale: string;
    actor?: { ipHash?: string; accountId?: string };
  }[] = [];

  return {
    calls,
    async execute(input: {
      message: string;
      locale: string;
      actor?: { ipHash?: string; accountId?: string };
    }) {
      calls.push(input);

      return { reply, fallback: false, links: [] };
    },
  };
}

function clickMetrics() {
  const events: AssistantMetricEvent[] = [];

  return {
    events,
    async record(input: readonly AssistantMetricEvent[]) {
      events.push(...input);
    },
  };
}

function availability(enabled: boolean) {
  return {
    async isEnabled() {
      return enabled;
    },
  };
}

describe("support.chat", () => {
  function conversationChat(result: unknown) {
    const calls: unknown[] = [];

    return {
      calls,
      async execute(input: unknown) {
        calls.push(input);

        return result as never;
      },
    };
  }

  function historyReader(result: unknown) {
    const calls: unknown[] = [];

    return {
      calls,
      async execute(input: unknown) {
        calls.push(input);

        return result as never;
      },
    };
  }

  it("delegates a conversation turn and returns the conversation credentials", async () => {
    const chat = conversationChat({
      status: "ok",
      answer: { reply: "respuesta", fallback: false, links: [] },
      conversation: {
        id: "conv-1",
        token: "token-value",
        expiresAt: new Date("2026-12-07T12:00:00Z"),
      },
    });

    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      chat,
    );

    const caller = router.createCaller({ user: null });

    const result = await caller.chat({
      message: "hola",
      locale: "es",
      conversationId: "conv-1",
      conversationToken: "a".repeat(32),
    });

    expect(result).toEqual({
      reply: "respuesta",
      fallback: false,
      links: [],
      conversation: {
        id: "conv-1",
        token: "token-value",
        expiresAt: "2026-12-07T12:00:00.000Z",
      },
    });
    expect(chat.calls[0]).toMatchObject({
      message: "hola",
      locale: "es",
      conversation: { conversationId: "conv-1", conversationToken: "a".repeat(32) },
    });
  });

  it("maps an invalid or expired conversation to NOT_FOUND", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      conversationChat({ status: "not_found" }),
    );

    await expect(
      router.createCaller({ user: null }).chat({
        message: "hola",
        locale: "es",
        conversationId: "conv-1",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("maps a full conversation to TOO_MANY_REQUESTS", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      conversationChat({ status: "limit_reached" }),
    );

    await expect(
      router.createCaller({ user: null }).chat({
        message: "hola",
        locale: "es",
        conversationId: "conv-1",
      }),
    ).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("rejects a token without a conversation id", async () => {
    const router = createSupportRouter();

    await expect(
      router.createCaller({ user: null }).chat({
        message: "hola",
        locale: "es",
        conversationToken: "a".repeat(32),
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("restores the text history with ISO timestamps", async () => {
    const reader = historyReader({
      status: "ok",
      messages: [
        {
          id: "m1",
          role: "assistant",
          content: "Encontré Taquería Casa Rosa.",
          links: [],
          createdAt: new Date("2026-12-06T12:00:00Z"),
        },
      ],
    });
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      flags(false, true, true),
      undefined,
      undefined,
      undefined,
      undefined,
      reader,
    );

    const result = await router.createCaller({ user: null }).history({
      conversationId: "conv-1",
      conversationToken: "a".repeat(32),
    });

    expect(result).toEqual({
      messages: [
        {
          id: "m1",
          role: "assistant",
          content: "Encontré Taquería Casa Rosa.",
          links: [],
          createdAt: "2026-12-06T12:00:00.000Z",
        },
      ],
    });
  });

  it("maps an invalid history credential to NOT_FOUND", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      flags(false, true, true),
      undefined,
      undefined,
      undefined,
      undefined,
      historyReader({ status: "not_found" }),
    );

    await expect(
      router.createCaller({ user: null }).history({
        conversationId: "conv-1",
        conversationToken: "a".repeat(32),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("does not restore history while the conversation flag is off", async () => {
    const reader = historyReader({ status: "ok", messages: [] });
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      flags(false, true, false),
      undefined,
      undefined,
      undefined,
      undefined,
      reader,
    );

    await expect(
      router.createCaller({ user: null }).history({
        conversationId: "conv-1",
        conversationToken: "a".repeat(32),
      }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    expect(reader.calls).toEqual([]);
  });

  it("returns no-AI fallback for history when the reader is not wired", async () => {
    const router = createSupportRouter();

    await expect(
      router.createCaller({ user: null }).history({
        conversationId: "conv-1",
        conversationToken: "a".repeat(32),
      }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("returns the no-AI fallback when no answerer is wired", async () => {
    const router = createSupportRouter();
    const caller = router.createCaller({ user: null });
    const result = await caller.chat({ message: "hola", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("no está disponible");
  });

  it("reports the global assistant switch through status", async () => {
    const enabledRouter = createSupportRouter(answerer("ok"), availability(true));
    const disabledRouter = createSupportRouter(answerer("ok"), availability(false));

    expect(await enabledRouter.createCaller({ user: null }).status()).toEqual({ enabled: true });
    expect(await disabledRouter.createCaller({ user: null }).status()).toEqual({ enabled: false });
  });

  it("returns the disabled fallback without calling the answer use case", async () => {
    const answer = answerer("respuesta");
    const router = createSupportRouter(answer, availability(false));
    const caller = router.createCaller({ user: null });
    const result = await caller.chat({ message: "hola", locale: "es" });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("desactivado");
    expect(answer.calls).toEqual([]);
  });

  it("delegates to the injected answer use case", async () => {
    const answer = answerer("respuesta");
    const router = createSupportRouter(answer);
    const caller = router.createCaller({ user: null });
    const result = await caller.chat({ message: "hola", locale: "es" });

    expect(result).toEqual({ reply: "respuesta", fallback: false, links: [] });
    expect(answer.calls).toEqual([{ message: "hola", locale: "es" }]);
  });

  it("normalizes an unsupported locale to en", async () => {
    const answer = answerer("ok");
    const router = createSupportRouter(answer);
    const caller = router.createCaller({ user: null });

    await caller.chat({ message: "hola", locale: "fr" });

    expect(answer.calls[0]?.locale).toBe("en");
  });

  it("propagates low-confidence suggestions for stateless and conversation answers", async () => {
    const suggestions = [
      { kind: "corrected_query" as const, label: 'Did you mean "hotcakes"?', query: "hotcakes" },
    ];

    const statelessAnswer = {
      async execute() {
        return { reply: "No encontré negocios.", fallback: true, links: [], suggestions };
      },
    };

    const statelessRouter = createSupportRouter(statelessAnswer);

    const statelessResult = await statelessRouter
      .createCaller({ user: null })
      .chat({ message: "hotkeks", locale: "en" });

    expect(statelessResult).toEqual({
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions,
    });

    const chat = conversationChat({
      status: "ok",
      answer: { reply: "No encontré negocios.", fallback: true, links: [], suggestions },
      conversation: {
        id: "conv-1",
        token: "token-value",
        expiresAt: new Date("2026-12-07T12:00:00Z"),
      },
    });

    const conversationRouter = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      chat,
    );

    const conversationResult = await conversationRouter.createCaller({ user: null }).chat({
      message: "hotkeks",
      locale: "en",
      conversationId: "conv-1",
      conversationToken: "a".repeat(32),
    });

    expect(conversationResult).toEqual({
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions,
      conversation: {
        id: "conv-1",
        token: "token-value",
        expiresAt: "2026-12-07T12:00:00.000Z",
      },
    });
  });

  it("passes the hashed IP and authenticated account to the answer use case", async () => {
    const answer = answerer("ok");
    const router = createSupportRouter(answer);

    const caller = router.createCaller({
      user: { id: "u1", accountId: "acc-1" },
      clientIpHash: "ip-hash",
    });

    await caller.chat({ message: "hola", locale: "es" });

    expect(answer.calls[0]?.actor).toEqual({ ipHash: "ip-hash", accountId: "acc-1" });
  });

  it("rejects message longer than 500 chars", async () => {
    const router = createSupportRouter(answerer("ok"));
    const caller = router.createCaller({ user: null });

    await expect(caller.chat({ message: "a".repeat(501), locale: "en" })).rejects.toThrow(
      "message is too long",
    );
  });

  it("rejects an empty message", async () => {
    const router = createSupportRouter(answerer("ok"));
    const caller = router.createCaller({ user: null });

    await expect(caller.chat({ message: "   ", locale: "es" })).rejects.toThrow(
      "message is required",
    );
  });
});

describe("support.describeImage", () => {
  it("returns the caption for the authenticated owner", async () => {
    const describe = describer({ status: "ready", caption: "Un plomero reparando una fuga" });
    const router = createSupportRouter(undefined, availability(true), describe, flags(true));

    const result = await router.createCaller(OWNER).describeImage({ mediaId: "med-1" });

    expect(result).toEqual({ caption: "Un plomero reparando una fuga" });
    expect(describe.calls).toEqual([{ accountId: "acc-1", mediaId: "med-1" }]);
  });

  it("requires an authenticated user", async () => {
    const describe = describer({ status: "ready", caption: "x" });
    const router = createSupportRouter(undefined, availability(true), describe, flags(true));

    await expect(
      router.createCaller({ user: null }).describeImage({ mediaId: "med-1" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(describe.calls).toEqual([]);
  });

  it("unavailable without the media context flag", async () => {
    const describe = describer({ status: "ready", caption: "x" });
    const router = createSupportRouter(undefined, availability(true), describe, flags(false));

    await expect(
      router.createCaller(OWNER).describeImage({ mediaId: "med-1" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    expect(describe.calls).toEqual([]);
  });

  it("unavailable while the global assistant switch is off", async () => {
    const describe = describer({ status: "ready", caption: "x" });
    const router = createSupportRouter(undefined, availability(false), describe, flags(true));

    await expect(
      router.createCaller(OWNER).describeImage({ mediaId: "med-1" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    expect(describe.calls).toEqual([]);
  });

  it("unavailable without a describe use case", async () => {
    const router = createSupportRouter(undefined, availability(true), undefined, flags(true));

    await expect(
      router.createCaller(OWNER).describeImage({ mediaId: "med-1" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("unavailable when the media flag evaluation fails", async () => {
    const describe = describer({ status: "ready", caption: "x" });
    const router = createSupportRouter(undefined, availability(true), describe, {
      async isEnabled() {
        throw new Error("flagship unavailable");
      },
    });

    await expect(
      router.createCaller(OWNER).describeImage({ mediaId: "med-1" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    expect(describe.calls).toEqual([]);
  });

  it("maps use case outcomes to transport errors", async () => {
    const cases: { status: DescribeMediaImageResult["status"]; code: string }[] = [
      { status: "not_found", code: "NOT_FOUND" },
      { status: "not_supported", code: "BAD_REQUEST" },
      { status: "not_ready", code: "CONFLICT" },
      { status: "budget_exhausted", code: "TOO_MANY_REQUESTS" },
      { status: "failed", code: "BAD_GATEWAY" },
    ];

    for (const { status, code } of cases) {
      const router = createSupportRouter(
        undefined,
        availability(true),
        describer({ status } as DescribeMediaImageResult),
        flags(true),
      );

      await expect(
        router.createCaller(OWNER).describeImage({ mediaId: "med-1" }),
      ).rejects.toMatchObject({ code });
    }
  });

  it("rejects an empty media id", async () => {
    const router = createSupportRouter(
      undefined,
      availability(true),
      describer({ status: "ready", caption: "x" }),
      flags(true),
    );

    await expect(router.createCaller(OWNER).describeImage({ mediaId: "" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });
});

describe("support.chat with a listener image", () => {
  const image = { mime: "image/jpeg", data: "AQID" };

  it("delegates the decoded image, locale and hashed IP to the image answerer", async () => {
    const answerImage = imageAnswerer("Coincidencia visual: Taquería Casa Rosa");

    const router = createSupportRouter(
      undefined,
      availability(true),
      undefined,
      flags(true),
      answerImage,
    );

    const caller = router.createCaller({ user: null, clientIpHash: "ip-hash" });

    const result = await caller.chat({ message: "¿qué negocio es?", locale: "es", image });

    expect(result).toEqual({
      reply: "Coincidencia visual: Taquería Casa Rosa",
      fallback: false,
      links: [],
    });
    expect(answerImage.calls).toHaveLength(1);
    expect(answerImage.calls[0]?.image.bytes).toEqual(new Uint8Array([1, 2, 3]));
    expect(answerImage.calls[0]?.image.mime).toBe("image/jpeg");
    expect(answerImage.calls[0]?.locale).toBe("es");
    expect(answerImage.calls[0]?.ipHash).toBe("ip-hash");
  });

  it("rejects an unsupported image type", async () => {
    const router = createSupportRouter(
      undefined,
      availability(true),
      undefined,
      flags(true),
      imageAnswerer(),
    );

    await expect(
      router.createCaller({ user: null }).chat({
        message: "¿qué es?",
        locale: "es",
        image: { mime: "image/gif", data: "AQID" },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects malformed base64", async () => {
    const router = createSupportRouter(
      undefined,
      availability(true),
      undefined,
      flags(true),
      imageAnswerer(),
    );

    await expect(
      router.createCaller({ user: null }).chat({
        message: "¿qué es?",
        locale: "es",
        image: { mime: "image/jpeg", data: "not base64 !!!" },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects an oversized image", async () => {
    const router = createSupportRouter(
      undefined,
      availability(true),
      undefined,
      flags(true),
      imageAnswerer(),
    );

    const data = Buffer.from(new Uint8Array(MAX_LISTENER_IMAGE_BYTES + 1)).toString("base64");

    await expect(
      router.createCaller({ user: null }).chat({
        message: "¿qué es?",
        locale: "es",
        image: { mime: "image/jpeg", data },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("returns the image fallback without media context", async () => {
    const answerImage = imageAnswerer();

    const router = createSupportRouter(
      undefined,
      availability(true),
      undefined,
      flags(false),
      answerImage,
    );

    const result = await router.createCaller({ user: null }).chat({
      message: "¿qué es?",
      locale: "es",
      image,
    });

    expect(result).toEqual({
      reply: IMAGE_QUERY_REPLIES.unavailable.es,
      fallback: true,
      links: [],
    });
    expect(answerImage.calls).toEqual([]);
  });

  it("returns the image fallback without an image answerer", async () => {
    const router = createSupportRouter(undefined, availability(true), undefined, flags(true));

    const result = await router.createCaller({ user: null }).chat({
      message: "¿qué es?",
      locale: "en",
      image,
    });

    expect(result).toEqual({
      reply: IMAGE_QUERY_REPLIES.unavailable.en,
      fallback: true,
      links: [],
    });
  });

  it("keeps the global assistant switch in front of the image path", async () => {
    const answerImage = imageAnswerer();

    const router = createSupportRouter(
      undefined,
      availability(false),
      undefined,
      flags(true),
      answerImage,
    );

    const result = await router.createCaller({ user: null }).chat({
      message: "¿qué es?",
      locale: "es",
      image,
    });

    expect(result.fallback).toBe(true);
    expect(result.reply).toContain("desactivado");
    expect(answerImage.calls).toEqual([]);
  });

  it("keeps the text path when the message has no image", async () => {
    const answer = answerer("respuesta de texto");
    const answerImage = imageAnswerer();

    const router = createSupportRouter(
      answer,
      availability(true),
      undefined,
      flags(true),
      answerImage,
    );

    const result = await router.createCaller({ user: null }).chat({
      message: "¿qué planes hay?",
      locale: "es",
    });

    expect(result).toEqual({ reply: "respuesta de texto", fallback: false, links: [] });
    expect(answerImage.calls).toEqual([]);
  });
});

describe("support.recordLinkClick", () => {
  it("records a click with the channel and media id", async () => {
    const metrics = clickMetrics();
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      metrics,
    );

    const result = await router.createCaller({ user: null }).recordLinkClick({
      businessId: "biz-1",
      channel: "highlighted",
      mediaId: "med-1",
    });

    expect(result).toEqual({ recorded: true });
    expect(metrics.events).toEqual([
      {
        businessId: "biz-1",
        mediaId: "med-1",
        kind: "click",
        channel: "highlighted",
      },
    ]);
  });

  it("records an organic business click without a media id", async () => {
    const metrics = clickMetrics();
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      metrics,
    );

    await router.createCaller({ user: null }).recordLinkClick({
      businessId: "biz-1",
      channel: "organic",
    });

    expect(metrics.events).toEqual([
      { businessId: "biz-1", mediaId: null, kind: "click", channel: "organic" },
    ]);
  });

  it("rejects an unknown channel", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      clickMetrics(),
    );

    await expect(
      router.createCaller({ user: null }).recordLinkClick({
        businessId: "biz-1",
        channel: "sponsored" as "organic",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("rejects an empty business id", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      clickMetrics(),
    );

    await expect(
      router.createCaller({ user: null }).recordLinkClick({
        businessId: "",
        channel: "organic",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("reports a click as not recorded when analytics are not wired", async () => {
    const router = createSupportRouter();

    const result = await router.createCaller({ user: null }).recordLinkClick({
      businessId: "biz-1",
      channel: "organic",
    });

    expect(result).toEqual({ recorded: false });
  });
});
