// @vitest-environment jsdom
import { AdsCarousel } from "@aqui-suena/ui/ads-carousel/components/ads-carousel";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const media = vi.hoisted(() => ({ md: false, lg: false, xl: false }));

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return {
    ...actual,
    useMedia: () => ({ ...media }),
  };
});

describe("AdsCarousel skeleton", () => {
  afterEach(() => {
    cleanup();
    media.md = false;
    media.lg = false;
    media.xl = false;
  });

  it("keeps the flyer above a natural-height details block on phones", () => {
    renderWithProviders(<AdsCarousel loading />, { locale: "es" });

    const root = screen.getByTestId("ads-carousel-loading");
    const flyer = screen.getByTestId("ads-carousel-loading-flyer");
    const details = screen.getByTestId("ads-carousel-loading-details");

    expect(getComputedStyle(root).flexDirection).toBe("column");
    expect(getComputedStyle(details).padding).toBe("16px");
    expect(getComputedStyle(details).flexGrow).toBe("0");
    expect(flyer.querySelectorAll('[data-testid="skeleton"]')).toHaveLength(1);
    expect(details.querySelectorAll('[data-testid="skeleton"]')).toHaveLength(3);
  });

  it("uses the desktop flyer width and a padded row layout on wide viewports", () => {
    media.md = true;
    media.lg = true;
    media.xl = true;

    renderWithProviders(<AdsCarousel loading />, { locale: "es" });

    const root = screen.getByTestId("ads-carousel-loading");
    const flyer = screen.getByTestId("ads-carousel-loading-flyer");
    const details = screen.getByTestId("ads-carousel-loading-details");

    expect(getComputedStyle(root).flexDirection).toBe("row");
    expect(getComputedStyle(flyer).width).toBe("480px");
    expect(getComputedStyle(details).padding).toBe("24px");
    expect(getComputedStyle(details).flexGrow).toBe("1");
    expect(details.querySelectorAll('[data-testid="skeleton"]')).toHaveLength(6);
  });
});
