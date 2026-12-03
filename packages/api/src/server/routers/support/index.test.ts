import { createSupportRouter } from "@aqui-suena/api/server/routers/support";
import { describe, expect, it } from "vitest";

function answerer(reply: string) {
  const calls: { message: string; locale: string }[] = [];

  return {
    calls,
    async execute(input: { message: string; locale: string }) {
      calls.push(input);

      return { reply, fallback: false };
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

    expect(result).toEqual({ reply: "respuesta", fallback: false });
    expect(answer.calls).toEqual([{ message: "hola", locale: "es" }]);
  });

  it("normalizes an unsupported locale to en", async () => {
    const answer = answerer("ok");
    const router = createSupportRouter(answer);
    const caller = router.createCaller({ user: null });

    await caller.chat({ message: "hola", locale: "fr" });

    expect(answer.calls[0]?.locale).toBe("en");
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
