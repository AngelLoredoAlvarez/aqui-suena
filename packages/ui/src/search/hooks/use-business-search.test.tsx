// @vitest-environment jsdom

import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.hoisted(() => ({
  fetchBusinessSearch: vi.fn(),
  resolveApiBaseUrl: vi.fn(),
}));

vi.mock("@aqui-suena/api/client/core", () => ({
  resolveApiBaseUrl: apiClient.resolveApiBaseUrl,
}));
vi.mock("@aqui-suena/api/client/directory", () => ({
  fetchBusinessSearch: apiClient.fetchBusinessSearch,
}));

function renderSearchHook(queryClient: QueryClient, q: string) {
  return renderHook(() => useBusinessSearch({ q }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

describe("useBusinessSearch", () => {
  beforeEach(() => {
    apiClient.fetchBusinessSearch.mockReset();
    apiClient.resolveApiBaseUrl.mockReset();
    apiClient.resolveApiBaseUrl.mockReturnValue("https://api.example.com");
    apiClient.fetchBusinessSearch.mockResolvedValue([]);
  });

  it("keys the query with the search input", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderSearchHook(queryClient, "casa");

    expect(queryClient.getQueryState(["business-search", { q: "casa" }])).toBeDefined();
  });

  it("resolves the base url and fetches through fetchBusinessSearch", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderSearchHook(queryClient, "casa");

    await waitFor(() => expect(apiClient.fetchBusinessSearch).toHaveBeenCalled());

    expect(apiClient.resolveApiBaseUrl).toHaveBeenCalledOnce();
    expect(apiClient.fetchBusinessSearch).toHaveBeenCalledWith(
      { q: "casa" },
      "https://api.example.com",
    );
  });

  it("does not fetch an empty term", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderSearchHook(queryClient, "   ");

    expect(result.current.fetchStatus).toBe("idle");
    expect(apiClient.fetchBusinessSearch).not.toHaveBeenCalled();
  });

  it("exposes the fetched items as query data", async () => {
    const items = [{ id: "casa", name: "Casa Rosa" }];
    apiClient.fetchBusinessSearch.mockResolvedValue(items);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderSearchHook(queryClient, "casa");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(items);
  });
});
