// @vitest-environment jsdom

import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { FlyerStrip } from "@aqui-suena/ui/ads-carousel/components/flyer-strip.native";
import type { FlyerStripMotion } from "@aqui-suena/ui/ads-carousel/components/flyer-strip-slots";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { Animated } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
  animatedViewProps: null as {
    transform?: unknown[];
    style?: unknown;
    children?: ReactNode;
  } | null,
  timingConfig: null as Record<string, unknown> | null,
  timingStarts: 0,
  timingStops: 0,
}));

vi.mock("@aqui-suena/ui/optimized-image", () => ({
  OptimizedImage: (props: { src: string; alt?: string }) => {
    return <img src={props.src} alt={props.alt ?? ""} />;
  },
}));

vi.mock("react-native", async () => {
  const React = await import("react");

  class FakeValue {
    private value = 0;

    read(): number {
      return this.value;
    }

    setValue(value: number): void {
      this.value = value;
    }
  }

  const AnimatedMock = {
    Value: FakeValue,
    View: (props: { transform?: unknown[]; style?: unknown; children?: ReactNode }) => {
      native.animatedViewProps = props;

      return React.createElement("div", { "data-testid": "flyer-strip-track" }, props.children);
    },
    timing: (value: unknown, config: Record<string, unknown>) => {
      native.timingConfig = { value, ...config };

      return { start: () => void native.timingStarts++, stop: () => void native.timingStops++ };
    },
  };

  return { Animated: AnimatedMock, Easing: { out: (easing: unknown) => easing, cubic: 1 } };
});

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

const AT_REST_MOTION: FlyerStripMotion = { nonce: 0, from: null };

type OffsetValue = { read(): number; setValue(value: number): void };

describe("FlyerStrip (native)", () => {
  afterEach(() => {
    cleanup();
    native.animatedViewProps = null;
    native.timingConfig = null;
    native.timingStarts = 0;
    native.timingStops = 0;
  });

  type StripView = { motion: FlyerStripMotion; dragging?: boolean };

  function renderStrip(width = 300) {
    const offset = new Animated.Value(0);

    const view = ({ motion, dragging = false }: StripView) => (
      <FlyerStrip
        items={ITEMS}
        index={0}
        width={width}
        dragging={dragging}
        offset={offset}
        motion={motion}
      />
    );

    const { rerender } = renderWithProviders(view({ motion: AT_REST_MOTION }));

    return {
      offset: offset as unknown as OffsetValue,
      rerender: (props: StripView) => rerender(view(props)),
    };
  }

  it("renders the current flyer between its wrapped neighbors", () => {
    renderStrip();

    expect(within(screen.getByTestId("flyer-strip-slide-previous")).getByAltText("Ad C"));
    expect(within(screen.getByTestId("flyer-strip-slide-current")).getByAltText("Ad A"));
    expect(within(screen.getByTestId("flyer-strip-slide-next")).getByAltText("Ad B"));
  });

  it("renders only the current flyer before the panel is measured", () => {
    renderStrip(0);

    expect(screen.getByTestId("flyer-strip-slide-current")).toBeTruthy();
    expect(screen.queryByTestId("flyer-strip-slide-previous")).toBeNull();
  });

  it("binds the shared offset value as the track transform", () => {
    const { offset } = renderStrip();

    const style = native.animatedViewProps?.style as
      | { transform?: { translateX: unknown }[] }
      | undefined;

    expect(style?.transform?.[0]?.translateX).toBe(offset);
  });

  it("parks at the commit offset and runs the settle timing to rest", () => {
    const { offset, rerender } = renderStrip();

    rerender({ motion: { nonce: 1, from: 255 } });

    expect(offset.read()).toBe(255);
    expect(native.timingConfig).toMatchObject({
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    });
    expect(native.timingStarts).toBe(1);
  });

  it("stops a running settle when a drag claims the gesture", () => {
    const { offset, rerender } = renderStrip();

    rerender({ motion: { nonce: 1, from: 255 } });
    expect(native.timingStops).toBe(0);

    rerender({ motion: { nonce: 1, from: 255 }, dragging: true });

    expect(native.timingStops).toBe(1);
    expect(offset.read()).toBe(255);
  });

  it("settles to rest without repositioning on a rejected drag", () => {
    const { offset, rerender } = renderStrip();

    rerender({ motion: { nonce: 1, from: null } });

    expect(offset.read()).toBe(0);
    expect(native.timingConfig).toMatchObject({ toValue: 0 });
    expect(native.timingStarts).toBe(1);
  });
});
