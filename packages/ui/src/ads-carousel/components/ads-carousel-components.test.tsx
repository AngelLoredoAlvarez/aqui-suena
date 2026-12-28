// @vitest-environment jsdom

import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { AdsCarousel } from "@aqui-suena/ui/ads-carousel/components/ads-carousel";
import {
  ContactActions,
  ContactRow,
  FlyerNavButton,
  ViewBusinessCta,
} from "@aqui-suena/ui/ads-carousel/components/carousel-parts";
import { FlyerStrip } from "@aqui-suena/ui/ads-carousel/components/flyer-strip";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);

describe("AdsCarousel skeleton", () => {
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

describe("ContactRow", () => {
  it("renders the label and value without an action", () => {
    renderWithProviders(<ContactRow label="Phone" value="+54 9 11 5555-1234" />);

    expect(screen.getByText("Phone")).toBeTruthy();
    expect(screen.getByText("+54 9 11 5555-1234")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ContactActions", () => {
  it("renders the whatsapp and directions actions on web", () => {
    renderWithProviders(<ContactActions />, { locale: "en" });

    expect(screen.queryByText("Call")).toBeNull();
    expect(screen.getByText("WhatsApp")).toBeTruthy();
    expect(screen.getByText("Get directions")).toBeTruthy();
  });

  it("hides the call action on web in Spanish", () => {
    renderWithProviders(<ContactActions />, { locale: "es" });

    expect(screen.queryByText("Llamar")).toBeNull();
    expect(screen.getByText("WhatsApp")).toBeTruthy();
    expect(screen.getByText("Cómo llegar")).toBeTruthy();
  });

  it("opens the WhatsApp and maps actions", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(<ContactActions phone="4871078749" address="Calle Hidalgo 214" />, {
      locale: "en",
    });

    fireEvent.click(screen.getByText("WhatsApp"));
    fireEvent.click(screen.getByText("Get directions"));

    expect(open).toHaveBeenNthCalledWith(
      1,
      "https://wa.me/524871078749",
      "_blank",
      "noopener,noreferrer",
    );
    expect(open).toHaveBeenNthCalledWith(
      2,
      "https://www.google.com/maps/search/?api=1&query=Calle%20Hidalgo%20214",
      "_blank",
      "noopener,noreferrer",
    );

    open.mockRestore();
  });
});

describe("ViewBusinessCta", () => {
  it("renders the label at the responsive size", () => {
    renderWithProviders(
      <ViewBusinessCta label="Ver negocio" isWide={false} fontSize={17} availableWidth={600} />,
      { locale: "es" },
    );

    expect(getComputedStyle(screen.getByText("Ver negocio")).fontSize).toBe("17px");
  });

  it("shrinks the label when the available width is narrow", () => {
    renderWithProviders(
      <ViewBusinessCta label="Ver negocio" isWide={false} fontSize={17} availableWidth={60} />,
      { locale: "es" },
    );

    const fontSize = Number.parseInt(
      getComputedStyle(screen.getByText("Ver negocio")).fontSize,
      10,
    );

    expect(fontSize).toBeLessThan(17);
    expect(fontSize).toBeGreaterThanOrEqual(11);
  });

  it("opens the business from the CTA", () => {
    const onPress = vi.fn();

    renderWithProviders(
      <ViewBusinessCta
        label="Ver negocio"
        isWide
        fontSize={16}
        availableWidth={490}
        onPress={onPress}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("ads-carousel-view-business"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("FlyerNavButton", () => {
  it("renders a previous button with the given label and fires onPress", () => {
    const onPress = vi.fn();
    renderWithProviders(
      <FlyerNavButton direction="previous" label="Previous ad" onPress={onPress} />,
    );

    const button = screen.getByRole("button", { name: "Previous ad" });
    expect(button.getAttribute("data-testid")).toBe("ads-carousel-previous");

    fireEvent.click(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("renders a next button with the given label", () => {
    renderWithProviders(<FlyerNavButton direction="next" label="Next ad" onPress={() => {}} />);

    expect(screen.getByRole("button", { name: "Next ad" }).getAttribute("data-testid")).toBe(
      "ads-carousel-next",
    );
  });
});

const FLYER_ITEMS: readonly AdsCarouselItem[] = [
  {
    id: "a",
    imageUrl: "https://example.com/a.png",
    alt: "Ad A",
    name: "Desayunos Casa Rosa",
    category: "food",
    delivery: true,
    plan: "commerce",
    isOpen: true,
  },
  {
    id: "b",
    imageUrl: "https://example.com/b.png",
    alt: "Ad B",
    name: "Dental Sonrisa",
    category: "health",
    delivery: false,
    plan: "trades",
    isOpen: false,
  },
  {
    id: "c",
    imageUrl: "https://example.com/c.png",
    alt: "Ad C",
    name: "Ferretería El Tornillo",
    category: "hardware",
    delivery: false,
    plan: "community",
    isOpen: true,
  },
];

const AT_REST_MOTION = { nonce: 0, from: null } as const;

function trackStyle(): string {
  return screen.getByTestId("flyer-strip-track").getAttribute("style") ?? "";
}

describe("FlyerStrip (web)", () => {
  it("renders the current flyer between its wrapped neighbors", () => {
    renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={1}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    expect(
      within(screen.getByTestId("flyer-strip-slide-previous")).getByAltText("Ad A"),
    ).toBeTruthy();
    expect(
      within(screen.getByTestId("flyer-strip-slide-current")).getByAltText("Ad B"),
    ).toBeTruthy();
    expect(within(screen.getByTestId("flyer-strip-slide-next")).getByAltText("Ad C")).toBeTruthy();
  });

  it("gives the first flyer the high fetch priority hint", () => {
    renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    expect(
      within(screen.getByTestId("flyer-strip-slide-current"))
        .getByAltText("Ad A")
        .getAttribute("fetchpriority"),
    ).toBe("high");
    expect(screen.getByAltText("Ad B").getAttribute("fetchpriority")).toBeNull();
  });

  it("wraps the first item's previous neighbor to the last flyer", () => {
    renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    expect(
      within(screen.getByTestId("flyer-strip-slide-previous")).getByAltText("Ad C"),
    ).toBeTruthy();
    expect(
      within(screen.getByTestId("flyer-strip-slide-current")).getByAltText("Ad A"),
    ).toBeTruthy();
    expect(within(screen.getByTestId("flyer-strip-slide-next")).getByAltText("Ad B")).toBeTruthy();
  });

  it("renders only the current flyer for a single item", () => {
    renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS.slice(0, 1)}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    expect(
      within(screen.getByTestId("flyer-strip-slide-current")).getByAltText("Ad A"),
    ).toBeTruthy();
    expect(screen.queryByTestId("flyer-strip-slide-previous")).toBeNull();
    expect(screen.queryByTestId("flyer-strip-slide-next")).toBeNull();
  });

  it("renders only the current flyer before the panel is measured", () => {
    renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={0}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    expect(screen.getByTestId("flyer-strip-slide-current")).toBeTruthy();
    expect(screen.queryByTestId("flyer-strip-slide-previous")).toBeNull();
  });

  it("follows the live drag offset clamped to one slide width", () => {
    const { rerender } = renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={true}
        offset={-120}
        motion={AT_REST_MOTION}
      />,
    );

    expect(trackStyle()).toMatch(/translateX\(-120px\)/);

    rerender(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={true}
        offset={-350}
        motion={AT_REST_MOTION}
      />,
    );

    expect(trackStyle()).toMatch(/translateX\(-300px\)/);
  });

  it("parks at the commit offset and settles back to rest", async () => {
    const { rerender } = renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={1}
        width={300}
        dragging={true}
        offset={-45}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={2}
        width={300}
        dragging={false}
        offset={0}
        motion={{ nonce: 1, from: 255 }}
      />,
    );

    expect(trackStyle()).toMatch(/translateX\(255px\)/);

    await waitFor(() => {
      expect(trackStyle()).toMatch(/translateX\(0px\)/);
    });

    expect(
      within(screen.getByTestId("flyer-strip-slide-current")).getByAltText("Ad C"),
    ).toBeTruthy();
  });

  it("springs back to rest when the release does not navigate", async () => {
    const { rerender } = renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={true}
        offset={-45}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={{ nonce: 1, from: null }}
      />,
    );

    await waitFor(() => {
      expect(trackStyle()).toMatch(/translateX\(0px\)/);
    });
  });

  it("enters from the right edge on a programmatic advance", async () => {
    const { rerender } = renderWithProviders(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={FLYER_ITEMS}
        index={1}
        width={300}
        dragging={false}
        offset={0}
        motion={{ nonce: 1, from: 300 }}
      />,
    );

    expect(trackStyle()).toMatch(/translateX\(300px\)/);

    await waitFor(() => {
      expect(trackStyle()).toMatch(/translateX\(0px\)/);
    });
  });
});
