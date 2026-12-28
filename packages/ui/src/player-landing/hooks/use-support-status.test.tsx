// @vitest-environment jsdom

import { useSupportStatus } from "@aqui-suena/ui/player-landing/hooks/use-support-status";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.hoisted(() => ({
  fetchSupportStatus: vi.fn(),
  resolveApiBaseUrl: vi.fn(),
}));

vi.mock("@aqui-suena/api/client/core", () => ({
  resolveApiBaseUrl: apiClient.resolveApiBaseUrl,
}));
vi.mock("@aqui-suena/api/client/support-status", () => ({
  fetchSupportStatus: apiClient.fetchSupportStatus,
}));

function renderSupportStatusHook(queryClient: QueryClient) {
  return renderHook(() => useSupportStatus(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

describe("useSupportStatus", () => {
  beforeEach(() => {
    apiClient.fetchSupportStatus.mockReset();
    apiClient.resolveApiBaseUrl.mockReset();
    apiClient.resolveApiBaseUrl.mockReturnValue("https://api.example.com");
    apiClient.fetchSupportStatus.mockResolvedValue({ enabled: true });
  });

  it("keys the query as support-status", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderSupportStatusHook(queryClient);

    expect(queryClient.getQueryState(["support-status"])).toBeDefined();
  });

  it("resolves the base url and fetches the status", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderSupportStatusHook(queryClient);

    await waitFor(() => expect(apiClient.fetchSupportStatus).toHaveBeenCalled());

    expect(apiClient.resolveApiBaseUrl).toHaveBeenCalledOnce();
    expect(apiClient.fetchSupportStatus).toHaveBeenCalledWith("https://api.example.com");
  });

  it("exposes the enabled flag as query data", async () => {
    apiClient.fetchSupportStatus.mockResolvedValue({ enabled: false });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderSupportStatusHook(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ enabled: false });
  });
});
