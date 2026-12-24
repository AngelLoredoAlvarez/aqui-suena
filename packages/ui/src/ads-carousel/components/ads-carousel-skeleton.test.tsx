// @vitest-environment jsdom
import { AdsCarousel } from "@aqui-suena/ui/ads-carousel/components/ads-carousel";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("AdsCarousel skeleton", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the flyer and details skeleton placeholders", () => {
    renderWithProviders(<AdsCarousel loading />, { locale: "es" });

    const root = screen.getByTestId("ads-carousel-loading");
    const flyer = screen.getByTestId("ads-carousel-loading-flyer");
    const details = screen.getByTestId("ads-carousel-loading-details");

    expect(root.classList.contains("ads-carousel-skeleton")).toBe(true);
    expect(flyer.classList.contains("ads-carousel-skeleton-flyer")).toBe(true);
    expect(details.classList.contains("ads-carousel-skeleton-details")).toBe(true);
    expect(screen.getByTestId("ads-carousel-loading-wide-details")).toBeTruthy();
    expect(flyer.querySelectorAll('[data-testid="skeleton"]')).toHaveLength(1);
    expect(details.querySelectorAll('[data-testid="skeleton"]')).toHaveLength(6);
  });
});
