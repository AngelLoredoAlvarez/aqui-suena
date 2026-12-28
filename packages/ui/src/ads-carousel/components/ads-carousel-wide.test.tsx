// @vitest-environment jsdom

import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { AdsCarousel } from "@aqui-suena/ui/ads-carousel/components/ads-carousel";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return {
    ...actual,
    useMedia: () => ({ md: true, lg: true, xl: true }),
  };
});

const ITEM: AdsCarouselItem = {
  id: "a",
  imageUrl: "https://example.com/a.png",
  alt: "Ad A",
  name: "Desayunos Casa Rosa",
  category: "food",
  delivery: true,
  plan: "commerce",
  isOpen: true,
  phone: "487 107 8749",
  address: "Calle Hidalgo 214, Centro, Rioverde",
};

describe("AdsCarousel wide details", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("keeps the contact list static and the actions outside the scroll area", () => {
    vi.useFakeTimers();
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(<AdsCarousel items={[ITEM]} />, { locale: "es" });

    const scroll = screen.getByTestId("ads-carousel-details-scroll") as HTMLElement;

    expect(scroll.classList.contains("hide-native-scrollbar")).toBe(true);
    expect(scroll.contains(screen.getByText("Teléfono"))).toBe(true);
    expect(scroll.contains(screen.getByText("Ver negocio"))).toBe(false);
    expect(scroll.contains(screen.getByText("Cómo llegar"))).toBe(false);
    expect(screen.queryByText("Llamar")).toBeNull();

    const phoneValue = within(scroll).getAllByText("487 107 8749")[0];
    expect(phoneValue).toBeTruthy();
    if (phoneValue !== undefined) {
      fireEvent.click(phoneValue);
    }
    expect(open).not.toHaveBeenCalled();

    Object.defineProperty(scroll, "clientHeight", { configurable: true, value: 150 });
    Object.defineProperty(scroll, "scrollHeight", { configurable: true, value: 500 });
    fireEvent.scroll(scroll);

    const area = screen.getByTestId("ads-carousel-details-scroll-area");
    const thumb = screen.getByTestId("ads-carousel-details-scroll-thumb");

    expect(thumb.getAttribute("data-visible")).toBe("true");
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(thumb.getAttribute("data-visible")).toBe("false");

    fireEvent(area, new Event("pointerenter"));
    expect(thumb.getAttribute("data-visible")).toBe("true");
    fireEvent(area, new Event("pointerleave"));
    expect(thumb.getAttribute("data-visible")).toBe("false");

    open.mockRestore();
  });

  it.each([
    { plan: "trades", label: "Ver servicios" },
    { plan: "commerce", label: "Ver negocio" },
  ] as const)("shows the $label CTA for the $plan plan", ({ plan, label }) => {
    renderWithProviders(<AdsCarousel items={[{ ...ITEM, plan }]} />, { locale: "es" });

    expect(screen.getByText(label)).toBeTruthy();
  });

  it("shows Ver servicios for a contractor category card", () => {
    renderWithProviders(
      <AdsCarousel items={[{ ...ITEM, category: "trades", plan: "commerce" }]} />,
      { locale: "es" },
    );

    expect(screen.getByText("Ver servicios")).toBeTruthy();
  });

  it("sizes the Ver negocio label for the web breakpoint", () => {
    renderWithProviders(<AdsCarousel items={[ITEM]} />, { locale: "es" });

    expect(getComputedStyle(screen.getByText("Ver negocio")).fontSize).toBe("17px");
  });

  it("opens the current business from the wide Ver negocio CTA", () => {
    const onOpenBusiness = vi.fn();
    renderWithProviders(<AdsCarousel items={[ITEM]} onOpenBusiness={onOpenBusiness} />, {
      locale: "es",
    });

    fireEvent.click(screen.getByTestId("ads-carousel-view-business"));

    expect(onOpenBusiness).toHaveBeenCalledWith("a");
  });

  it("hides the Ver negocio CTA for the community plan", () => {
    renderWithProviders(<AdsCarousel items={[{ ...ITEM, plan: "community" }]} />, {
      locale: "es",
    });

    expect(screen.queryByText("Ver negocio")).toBeNull();
    expect(screen.queryByText("Llamar")).toBeNull();
    expect(screen.getByText("Cómo llegar")).toBeTruthy();
    expect(screen.getByText("Teléfono")).toBeTruthy();
  });
});
