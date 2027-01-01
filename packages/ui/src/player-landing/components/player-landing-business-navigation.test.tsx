// @vitest-environment jsdom

import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { PlayerLanding } from "@aqui-suena/ui/player-landing/components/player-landing";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const ads = vi.hoisted(() => ({
  items: [
    {
      id: "a",
      imageUrl: "https://example.com/a.png",
      alt: "Ad A",
      name: "Casa Rosa",
      category: "food",
      delivery: true,
      plan: "commerce",
      isOpen: true,
    },
  ] satisfies AdsCarouselItem[],
}));

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return {
    ...actual,
    useMedia: () => ({ md: true, lg: true, xl: false }),
  };
});

vi.mock("@aqui-suena/ui/ads-carousel/hooks/use-ads-carousel", () => ({
  useAdsCarousel: () => ({ data: ads.items, isPending: false, isError: false }),
}));

vi.mock("@aqui-suena/ui/player-landing/hooks/use-listener-status", () => ({
  useListenerStatus: () => ({ status: "success", data: { listeners: 3 } }),
}));

vi.mock("@aqui-suena/ui/player-landing/hooks/use-support-status", () => ({
  useSupportStatus: () => ({ data: { enabled: true } }),
}));

vi.mock("@aqui-suena/ui/playback", () => ({
  PlaybackProvider: ({ children }: { children: ReactNode }) => children,
  useOptionalPlayback: () => null,
  usePlayback: () => ({
    status: "idle",
    activeUrl: null,
    pause: () => {},
    resume: () => {},
    activate: () => {},
  }),
}));

describe("PlayerLanding business navigation", () => {
  afterEach(() => {
    cleanup();
  });

  it("opens a sidebar business on a wide web viewport", async () => {
    const onSelectBusiness = vi.fn();
    renderWithProviders(<PlayerLanding onSelectBusiness={onSelectBusiness} />, { locale: "en" });

    fireEvent.click(await screen.findByTestId("business-card-a"));

    expect(onSelectBusiness).toHaveBeenCalledWith("a");
  });

  it("opens the advertised business from the wide carousel CTA", () => {
    const onSelectBusiness = vi.fn();
    renderWithProviders(<PlayerLanding onSelectBusiness={onSelectBusiness} />, { locale: "en" });

    fireEvent.click(screen.getByTestId("ads-carousel-view-business"));

    expect(onSelectBusiness).toHaveBeenCalledWith("a");
  });
});
