import { fetchSpotStatus } from "@aqui-suena/api/client/spots";
import { afterEach, describe, expect, it, vi } from "vitest";

function makeTrpcResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ result: { data } }),
  } as unknown as Response;
}

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("fetchSpotStatus", () => {
  it("returns the parsed status", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ enabled: true, eligible: true })) as typeof fetch;

    await expect(fetchSpotStatus("https://api.example.com")).resolves.toEqual({
      enabled: true,
      eligible: true,
    });
    expect(globalThis.fetch).toHaveBeenCalledWith("https://api.example.com/trpc/spots.status");
  });

  it("rejects malformed payloads", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ enabled: "yes" })) as typeof fetch;

    await expect(fetchSpotStatus("https://api.example.com")).rejects.toThrow();
  });
});
