// @vitest-environment jsdom
import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { FlyerStrip } from "@aqui-suena/ui/ads-carousel/components/flyer-strip";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

const ITEMS: readonly AdsCarouselItem[] = [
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
  afterEach(() => {
    cleanup();
  });

  it("renders the current flyer between its wrapped neighbors", () => {
    renderWithProviders(
      <FlyerStrip
        items={ITEMS}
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
        items={ITEMS}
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
        items={ITEMS}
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
        items={ITEMS.slice(0, 1)}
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
        items={ITEMS}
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
        items={ITEMS}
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
        items={ITEMS}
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
        items={ITEMS}
        index={1}
        width={300}
        dragging={true}
        offset={-45}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={ITEMS}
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
        items={ITEMS}
        index={0}
        width={300}
        dragging={true}
        offset={-45}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={ITEMS}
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
        items={ITEMS}
        index={0}
        width={300}
        dragging={false}
        offset={0}
        motion={AT_REST_MOTION}
      />,
    );

    rerender(
      <FlyerStrip
        items={ITEMS}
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
