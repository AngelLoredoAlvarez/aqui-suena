import {
  corsHeaders,
  DEFAULT_ALLOWED_ORIGINS,
  preflightHeaders,
  resolveCors,
} from "@aqui-suena/api/server/http/middleware/cors";
import { describe, expect, it } from "vitest";

describe("resolveCors", () => {
  it("allows a request without an Origin header, because React Native sends none", () => {
    expect(resolveCors(null, DEFAULT_ALLOWED_ORIGINS)).toEqual({ allowed: true, origin: null });
  });

  it("allows the Tauri custom protocol used on Linux and macOS", () => {
    expect(resolveCors("tauri://localhost", DEFAULT_ALLOWED_ORIGINS)).toEqual({
      allowed: true,
      origin: "tauri://localhost",
    });
  });

  it("allows the Tauri origin used on Windows", () => {
    expect(resolveCors("http://tauri.localhost", DEFAULT_ALLOWED_ORIGINS).allowed).toBe(true);
  });

  it("allows the web development server", () => {
    expect(resolveCors("http://localhost:3000", DEFAULT_ALLOWED_ORIGINS).allowed).toBe(true);
  });

  it("refuses an origin that is not on the list", () => {
    expect(resolveCors("http://evil.example", DEFAULT_ALLOWED_ORIGINS)).toEqual({
      allowed: false,
      origin: "http://evil.example",
    });
  });

  it("allows a Workers Preview origin matched by a one-wildcard pattern", () => {
    const allowedOrigins = [
      "http://localhost:3000",
      "https://aqui-suena-staging.17labs.workers.dev",
      "https://*-aqui-suena-staging.17labs.workers.dev",
    ];
    const origin = "https://feature-login-aqui-suena-staging.17labs.workers.dev";

    expect(resolveCors(origin, allowedOrigins)).toEqual({ allowed: true, origin });
  });

  it("does not match outside the wildcard suffix", () => {
    const allowedOrigins = ["https://*-aqui-suena-staging.17labs.workers.dev"];

    expect(
      resolveCors(
        "https://feature-aqui-suena-staging.17labs.workers.dev.evil.example",
        allowedOrigins,
      ).allowed,
    ).toBe(false);
  });

  it("ignores patterns with more than one wildcard", () => {
    expect(resolveCors("https://a.example", ["https://*.example"]).allowed).toBe(true);
    expect(resolveCors("https://a.b.example", ["https://*.*.example"]).allowed).toBe(false);
  });
});

describe("corsHeaders", () => {
  it("always varies on Origin so a cache never replays a foreign response", () => {
    expect(corsHeaders(null)).toEqual({ vary: "Origin" });
  });

  it("echoes the request origin instead of a wildcard", () => {
    expect(corsHeaders("tauri://localhost")).toEqual({
      vary: "Origin",
      "access-control-allow-origin": "tauri://localhost",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,authorization",
    });
  });

  it("adds the preflight cache lifetime only to preflight responses", () => {
    expect(preflightHeaders("http://tauri.localhost")["access-control-max-age"]).toBe("600");
    expect(corsHeaders("http://tauri.localhost")["access-control-max-age"]).toBeUndefined();
  });
});
