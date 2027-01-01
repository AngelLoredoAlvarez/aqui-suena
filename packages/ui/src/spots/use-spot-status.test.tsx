// @vitest-environment jsdom

import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  fetchSpotStatus: vi.fn(),
  resolveApiBaseUrl: vi.fn(),
}));

vi.mock("@aqui-suena/api/client/core", () => ({
  resolveApiBaseUrl: api.resolveApiBaseUrl,
}));

vi.mock("@aqui-suena/api/client/spots", () => ({
  fetchSpotStatus: api.fetchSpotStatus,
}));

function renderSpotStatus(queryClient: QueryClient, enabled?: boolean) {
  return renderHook(() => useSpotStatus(enabled), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  api.fetchSpotStatus.mockReset();
  api.resolveApiBaseUrl.mockReset();
  api.resolveApiBaseUrl.mockReturnValue("https://api.example.com");
  api.fetchSpotStatus.mockResolvedValue({ enabled: true, eligible: true });
});

describe("useSpotStatus", () => {
  it("keys the query as spot-status", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderSpotStatus(queryClient);

    expect(queryClient.getQueryState(["spot-status"])).toBeDefined();
  });

  it("resolves the base url, fetches the status and keeps it fresh", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderSpotStatus(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.resolveApiBaseUrl).toHaveBeenCalledOnce();
    expect(api.fetchSpotStatus).toHaveBeenCalledWith("https://api.example.com");
    expect(result.current.data).toEqual({ enabled: true, eligible: true });
    expect(result.current.isStale).toBe(false);
  });

  it("skips the request when it is disabled", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderSpotStatus(queryClient, false);

    await waitFor(() => expect(result.current.fetchStatus).toBe("idle"));

    expect(api.fetchSpotStatus).not.toHaveBeenCalled();
  });
});
