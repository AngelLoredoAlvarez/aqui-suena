// @vitest-environment jsdom

import { DetailMediaCarousel } from "@aqui-suena/ui/catalog-detail/components/detail-media-carousel";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

const ITEMS = [
  { id: "p1", url: "https://img.example.com/1.png" },
  { id: "p2", url: "https://img.example.com/2.png" },
  { id: "p3", url: "https://img.example.com/3.png" },
];

function currentImage() {
  return within(screen.getByTestId("product-detail-photo-strip-slide-current")).getByAltText(
    "Producto",
  );
}

describe("DetailMediaCarousel", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a single image without navigation controls", () => {
    renderWithProviders(
      <DetailMediaCarousel
        items={ITEMS.slice(0, 1)}
        alt="Producto"
        placeholderIcon="image"
        testIDPrefix="product-detail-photo"
      />,
      { locale: "es" },
    );

    expect(currentImage().getAttribute("src")).toBe(ITEMS[0]?.url);
    expect(screen.queryByRole("button", { name: "Imagen siguiente" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver imagen 1 de 1" })).toBeNull();
  });

  it("navigates the allowed images with buttons, dots and swipe", () => {
    renderWithProviders(
      <DetailMediaCarousel
        items={ITEMS}
        alt="Producto"
        placeholderIcon="image"
        testIDPrefix="product-detail-photo"
      />,
      { locale: "es" },
    );

    expect(currentImage().getAttribute("src")).toBe(ITEMS[0]?.url);
    expect(screen.getByRole("button", { name: "Ver imagen 1 de 3" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver imagen 3 de 3" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Imagen siguiente" }));
    expect(currentImage().getAttribute("src")).toBe(ITEMS[1]?.url);

    fireEvent.click(screen.getByRole("button", { name: "Ver imagen 3 de 3" }));
    expect(currentImage().getAttribute("src")).toBe(ITEMS[2]?.url);

    const carousel = screen.getByTestId("product-detail-photo-carousel");

    fireEvent.pointerDown(carousel, { clientX: 220, clientY: 120 });
    fireEvent.pointerMove(carousel, { clientX: 120, clientY: 124 });
    fireEvent.pointerUp(carousel, { clientX: 120, clientY: 124 });
    expect(currentImage().getAttribute("src")).toBe(ITEMS[0]?.url);

    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    expect(currentImage().getAttribute("src")).toBe(ITEMS[2]?.url);
  });

  it("renders the placeholder when no images are available", () => {
    renderWithProviders(
      <DetailMediaCarousel
        items={[]}
        alt="Producto"
        placeholderIcon="image"
        testIDPrefix="product-detail-photo"
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("product-detail-photo-carousel").querySelector("svg")).toBeTruthy();
    expect(screen.queryByTestId("optimized-image")).toBeNull();
  });
});
