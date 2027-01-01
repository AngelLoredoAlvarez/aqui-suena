// @vitest-environment jsdom

import { EARLY_ADS_KEY } from "@aqui-suena/ui/ads-carousel/early-ads";
import { useAdsCarousel } from "@aqui-suena/ui/ads-carousel/hooks/use-ads-carousel";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.hoisted(() => ({
  fetchAdsCarousel: vi.fn(),
  parseAdsCarousel: vi.fn(),
  resolveApiBaseUrl: vi.fn(),
}));

vi.mock("@aqui-suena/api/client/core", () => ({
  resolveApiBaseUrl: apiClient.resolveApiBaseUrl,
}));
vi.mock("@aqui-suena/api/client/ads", () => ({
  fetchAdsCarousel: apiClient.fetchAdsCarousel,
  parseAdsCarousel: apiClient.parseAdsCarousel,
}));

function renderAdsCarouselHook(queryClient: QueryClient) {
  return renderHook(() => useAdsCarousel(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

describe("useAdsCarousel", () => {
  beforeEach(() => {
    apiClient.fetchAdsCarousel.mockReset();
    apiClient.parseAdsCarousel.mockReset();
    apiClient.resolveApiBaseUrl.mockReset();
    apiClient.resolveApiBaseUrl.mockReturnValue("https://api.example.com");
    apiClient.fetchAdsCarousel.mockResolvedValue([]);
    apiClient.parseAdsCarousel.mockImplementation((data: unknown) => data);
  });

  afterEach(() => {
    delete (window as unknown as Record<string, unknown>)[EARLY_ADS_KEY];
  });

  it("keys the query as ads-carousel", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderAdsCarouselHook(queryClient);

    expect(queryClient.getQueryState(["ads-carousel"])).toBeDefined();
  });

  it("resolves the base url and fetches through fetchAdsCarousel", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderAdsCarouselHook(queryClient);

    await waitFor(() => expect(apiClient.fetchAdsCarousel).toHaveBeenCalled());

    expect(apiClient.resolveApiBaseUrl).toHaveBeenCalledOnce();
    expect(apiClient.fetchAdsCarousel).toHaveBeenCalledWith("https://api.example.com");
  });

  it("consumes the early payload without issuing a second request", async () => {
    const items = [{ id: "early" }];
    (window as unknown as Record<string, unknown>)[EARLY_ADS_KEY] = Promise.resolve(items);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderAdsCarouselHook(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.parseAdsCarousel).toHaveBeenCalledWith(items);
    expect(apiClient.fetchAdsCarousel).not.toHaveBeenCalled();
  });

  it("falls back to a fresh request when the early payload failed", async () => {
    (window as unknown as Record<string, unknown>)[EARLY_ADS_KEY] = Promise.reject(
      new Error("offline"),
    );
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderAdsCarouselHook(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.fetchAdsCarousel).toHaveBeenCalledWith("https://api.example.com");
  });

  it("falls back to a fresh request when the early payload is invalid", async () => {
    (window as unknown as Record<string, unknown>)[EARLY_ADS_KEY] = Promise.resolve("not-an-array");
    apiClient.parseAdsCarousel.mockImplementation(() => {
      throw new Error("invalid");
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderAdsCarouselHook(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiClient.fetchAdsCarousel).toHaveBeenCalledWith("https://api.example.com");
  });

  it("starts with the build-time initial ads before refetching", async () => {
    const initialAds = [
      {
        id: "build-ad",
        imageUrl: "/landing-preview.webp",
        alt: "Flyer de Casa Rosa",
        name: "Casa Rosa",
        category: "food",
        delivery: true,
        plan: "community" as const,
        isOpen: true,
      },
    ];

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useAdsCarousel(initialAds), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });

    expect(result.current.data).toEqual(initialAds);
    expect(result.current.isPending).toBe(false);
  });

  it("keeps build-time initial ads fresh without an immediate refetch", async () => {
    const initialAds = [
      {
        id: "build-ad",
        imageUrl: "/landing-preview.webp",
        alt: "Flyer de Casa Rosa",
        name: "Casa Rosa",
        category: "food",
        delivery: true,
        plan: "community" as const,
        isOpen: true,
      },
    ];
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useAdsCarousel(initialAds), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(result.current.data).toEqual(initialAds);
    expect(apiClient.fetchAdsCarousel).not.toHaveBeenCalled();
  });

  it("exposes the fetched items as query data", async () => {
    const items = [
      {
        id: "a",
        imageUrl: "https://example.com/a.png",
        alt: "Ad A",
        name: "Casa Rosa",
        category: "food",
        delivery: true,
        plan: "community",
        isOpen: true,
      },
    ];
    apiClient.fetchAdsCarousel.mockResolvedValue(items);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderAdsCarouselHook(queryClient);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(items);
  });
});
