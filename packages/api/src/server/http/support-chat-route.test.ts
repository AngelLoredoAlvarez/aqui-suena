import { createApp } from "@aqui-suena/api/server/http/app";
import { describe, expect, it, vi } from "vitest";

describe("support.chat over HTTP", () => {
  it("accepts the raw JSON input of a tRPC mutation", async () => {
    const answer = vi.fn(async () => ({ reply: "respuesta", fallback: false, links: [] }));
    const app = createApp({
      allowedOrigins: [],
      logRequests: false,
      supportAnswer: { execute: answer },
    });

    const response = await app.request("https://api.test/trpc/support.chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "hola", locale: "es" }),
    });

    expect(response.status).toBe(200);
    expect(answer).toHaveBeenCalledWith({ message: "hola", locale: "es" });

    const payload = (await response.json()) as { result?: { data?: unknown } };

    expect(payload.result?.data).toEqual({ reply: "respuesta", fallback: false, links: [] });
  });

  it("rejects a message that is missing", async () => {
    const app = createApp({ allowedOrigins: [], logRequests: false });

    const response = await app.request("https://api.test/trpc/support.chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: "es" }),
    });

    expect(response.status).toBe(400);
  });
});
