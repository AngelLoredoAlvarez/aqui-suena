// @vitest-environment jsdom

import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { BusinessCard } from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import { FilterChip } from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

describe("FilterChip", () => {
  it("renders the label and reflects the selected state", () => {
    renderWithProviders(<FilterChip filter="all" label="All" selected onSelect={() => {}} />);

    expect(screen.getByTestId("landing-filter-all").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("All")).toBeTruthy();
  });

  it("reports unselected chips as not pressed", () => {
    renderWithProviders(
      <FilterChip filter="all" label="All" selected={false} onSelect={() => {}} />,
    );

    expect(screen.getByTestId("landing-filter-all").getAttribute("aria-pressed")).toBe("false");
  });

  it("selects its filter when clicked", () => {
    const onSelect = vi.fn();
    renderWithProviders(
      <FilterChip filter="delivery" label="Delivery" selected={false} onSelect={onSelect} />,
    );

    fireEvent.click(screen.getByTestId("landing-filter-delivery"));

    expect(onSelect).toHaveBeenCalledWith("delivery");
  });
});

const ITEM: AdsCarouselItem = {
  id: "a",
  imageUrl: "https://example.com/a.png",
  alt: "Ad A",
  name: "Casa Rosa",
  category: "food",
  delivery: true,
  plan: "community",
  isOpen: true,
};

describe("BusinessCard", () => {
  it("renders the initials, name and localized category chip", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} />, { locale: "en" });

    expect(screen.getByTestId("business-card-a")).toBeTruthy();
    expect(screen.getByText("CR")).toBeTruthy();
    expect(screen.getByText("Casa Rosa")).toBeTruthy();
    expect(screen.getByTestId("business-card-a-category").textContent).toBe("Food");
  });

  it("renders the business logo image when a logo URL exists", () => {
    renderWithProviders(
      <BusinessCard item={{ ...ITEM, logoUrl: "https://example.com/logo.png" }} selected={false} />,
      { locale: "en" },
    );

    const logo = screen.getByTestId("business-card-a-logo");

    expect(logo.querySelector('[data-testid="optimized-image"]')).toBeTruthy();
    expect(screen.queryByText("CR")).toBeNull();
  });

  it("falls back to name initials skipping particles when there is no logo", () => {
    renderWithProviders(
      <BusinessCard item={{ ...ITEM, name: "El Sazón de Ale" }} selected={false} />,
      { locale: "en" },
    );

    expect(screen.getByTestId("business-card-a-logo").textContent).toBe("SA");
  });

  it("renders the category chip beside the open/closed chip", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} />, { locale: "en" });

    const category = screen.getByTestId("business-card-a-category");
    const status = screen.getByTestId("business-card-a-status");

    expect(category.parentElement).toBe(status.parentElement);
  });

  it("localizes the category chip", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} />, { locale: "es" });

    expect(screen.getByTestId("business-card-a-category").textContent).toBe("Comida");
  });

  it("colors the category chip with the theme token of its business type", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} />, { locale: "en" });

    expect(getComputedStyle(screen.getByTestId("business-card-a-category")).color).toBe(
      "rgb(242, 184, 75)",
    );
  });

  it("keeps the chip neutral for uncategorized businesses", () => {
    renderWithProviders(<BusinessCard item={{ ...ITEM, category: "other" }} selected={false} />, {
      locale: "en",
    });

    expect(getComputedStyle(screen.getByTestId("business-card-a-category")).color).toBe(
      "rgb(163, 179, 194)",
    );
  });

  it("shrinks a long name to fit the measured width", () => {
    const longName = "Comida Casera con Sabor a Perú";
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 120 } as DOMRect);

    renderWithProviders(<BusinessCard item={{ ...ITEM, name: longName }} selected={false} />, {
      locale: "en",
    });

    rectSpy.mockRestore();

    expect(getComputedStyle(screen.getByText(longName)).fontSize).toBe("8px");
  });

  it("shows the open badge for an open business", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} />, { locale: "en" });

    expect(screen.getByText("Open")).toBeTruthy();
  });

  it("shows the closed badge for a closed business", () => {
    renderWithProviders(<BusinessCard item={{ ...ITEM, isOpen: false }} selected={false} />, {
      locale: "en",
    });

    expect(screen.getByText("Closed")).toBeTruthy();
  });

  it("calls onPress when clicked", () => {
    const onPress = vi.fn();
    renderWithProviders(<BusinessCard item={ITEM} selected={false} onPress={onPress} />, {
      locale: "en",
    });

    fireEvent.click(screen.getByTestId("business-card-a"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("renders the subcategory label and the product match without a plan badge", () => {
    renderWithProviders(
      <BusinessCard
        item={{ ...ITEM, plan: "commerce", subcategory: "laundry" }}
        selected={false}
        product={{ name: "Licuado de fresa", price: 4500 }}
      />,
      { locale: "es" },
    );

    expect(screen.queryByTestId("business-card-a-plan")).toBeNull();
    expect(screen.getByTestId("business-card-a-product").textContent).toBe(
      "Producto: Licuado de fresa · $45.00",
    );
    expect(screen.getByTestId("business-card-a-category").textContent).toBe("Lavanderías");
  });

  it("highlights the matched part of the name", () => {
    renderWithProviders(<BusinessCard item={ITEM} selected={false} query="Casa" />, {
      locale: "en",
    });

    expect(screen.getByText("Casa")).toBeTruthy();
    expect(screen.getByText("Rosa", { exact: false })).toBeTruthy();
  });
});
