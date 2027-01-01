import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { type AppOptions, createApp } from "@aqui-suena/api/server/http/app";
import { describe, expect, it, vi } from "vitest";

const ALLOWED_ORIGIN = "http://localhost:3000";

function app(overrides: Partial<AppOptions> = {}) {
  return createApp({
    allowedOrigins: [ALLOWED_ORIGIN],
    logRequests: false,
    ...overrides,
  });
}

describe("createApp", () => {
  it("reports health with and without media storage", async () => {
    const unconfigured = await app().request("/health");

    expect(unconfigured.status).toBe(200);
    await expect(unconfigured.json()).resolves.toEqual({
      status: "ok",
      media: "unconfigured",
    });

    const configured = await app({ mediaStorage: new InMemoryObjectStorage() }).request(
      "/health/deep",
    );

    expect(configured.status).toBe(200);
    await expect(configured.json()).resolves.toEqual({ status: "ok", media: "configured" });
  });

  it("answers unknown routes with a plain 404", async () => {
    const response = await app().request("/does-not-exist");

    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toBe("not found");
  });

  it("refuses unknown origins before any route runs", async () => {
    const response = await app().request("/health", { headers: { origin: "https://evil.test" } });

    expect(response.status).toBe(403);
    await expect(response.text()).resolves.toBe("forbidden origin");
    expect(response.headers.get("vary")).toBe("Origin");
  });

  it("answers preflight requests with CORS headers", async () => {
    const withOrigin = await app().request("/health", {
      method: "OPTIONS",
      headers: { origin: ALLOWED_ORIGIN },
    });

    expect(withOrigin.status).toBe(204);
    expect(withOrigin.headers.get("access-control-allow-origin")).toBe(ALLOWED_ORIGIN);
    expect(withOrigin.headers.get("access-control-max-age")).toBe("600");

    const withoutOrigin = await app().request("/health", { method: "OPTIONS" });

    expect(withoutOrigin.status).toBe(204);
    expect(withoutOrigin.headers.get("vary")).toBe("Origin");
    expect(withoutOrigin.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("stamps CORS headers on the final response", async () => {
    const response = await app().request("/health", { headers: { origin: ALLOWED_ORIGIN } });

    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe(ALLOWED_ORIGIN);
    expect(response.headers.get("access-control-allow-methods")).toBe("GET,POST,OPTIONS");
  });

  it("allows requests without an origin header", async () => {
    const response = await app().request("/health");

    expect(response.status).toBe(200);
    expect(response.headers.get("vary")).toBe("Origin");
  });

  it("proxies allowlisted stream URLs through the injected fetch", async () => {
    const upstreamFetch = vi.fn(async () => new Response("audio-bytes", { status: 200 }));
    const response = await app({ upstreamFetch }).request(
      "/stream?url=https%3A%2F%2Fice1.somafm.com%2Fsomagrooves",
    );

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe("audio-bytes");
    expect(upstreamFetch).toHaveBeenCalledWith(
      "https://ice1.somafm.com/somagrooves",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    const missing = await app({ upstreamFetch }).request("/stream");

    expect(missing.status).toBe(400);

    const forbidden = await app({ upstreamFetch }).request(
      "/stream?url=https%3A%2F%2Fevil.test%2Fstream",
    );

    expect(forbidden.status).toBe(403);
  });

  it("answers webhooks with 503 until a handler is wired", async () => {
    const conekta = await app().request("/webhooks/conekta", { method: "POST" });

    expect(conekta.status).toBe(503);
    await expect(conekta.text()).resolves.toBe("webhook not configured");

    const supabase = await app().request("/webhooks/supabase/send-email", { method: "POST" });

    expect(supabase.status).toBe(503);
    await expect(supabase.text()).resolves.toBe("webhook not configured");
  });

  it("uses the injected webhook handlers", async () => {
    const conekta = await app({
      conektaWebhook: (c) => c.text("conekta-ok"),
      supabaseSendEmailHook: (c) => c.text("email-ok"),
    }).request("/webhooks/conekta", { method: "POST" });

    await expect(conekta.text()).resolves.toBe("conekta-ok");

    const supabase = await app({
      supabaseSendEmailHook: (c) => c.text("email-ok"),
    }).request("/webhooks/supabase/send-email", { method: "POST" });

    await expect(supabase.text()).resolves.toBe("email-ok");
  });

  it("rate limits traffic except the public image routes", async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const limited = await app({ rateLimiter: { limit } }).request("/health");

    expect(limited.status).toBe(429);
    await expect(limited.text()).resolves.toBe("too many requests");
    expect(limit).toHaveBeenCalledWith({ key: "unknown" });

    limit.mockClear();
    await app({ rateLimiter: { limit } }).request("/images/biz-1/flyer");

    expect(limit).not.toHaveBeenCalled();
  });

  it("mounts the tRPC router and its own middleware", async () => {
    const response = await app().request("/trpc/does.not.exist");

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.headers.get("vary")).toBe("Origin");
  });

  it("logs requests unless logging is disabled", async () => {
    const logger = { log: vi.fn(), error: vi.fn() };

    await createApp({ allowedOrigins: [ALLOWED_ORIGIN], logger, logRequests: true }).request(
      "/health",
    );
    expect(logger.log).toHaveBeenCalled();

    logger.log.mockClear();
    await createApp({ allowedOrigins: [ALLOWED_ORIGIN], logger, logRequests: false }).request(
      "/health",
    );
    expect(logger.log).not.toHaveBeenCalled();
  });
});
