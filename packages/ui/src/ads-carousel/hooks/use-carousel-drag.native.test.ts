// @vitest-environment jsdom

import type { CarouselDragRelease } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag";
import { useCarouselDrag } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag.native";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
  config: null as Record<string, (...args: never[]) => unknown> | null,
  panHandlers: {} as Record<string, unknown>,
  values: [] as { read: () => number }[],
}));

vi.mock("react-native", () => {
  class FakeValue {
    private value = 0;

    constructor() {
      native.values.push({ read: () => this.value });
    }

    setValue(value: number): void {
      this.value = value;
    }

    read(): number {
      return this.value;
    }
  }

  const PanResponder = {
    create: (config: Record<string, (...args: never[]) => unknown>) => {
      native.config = config;

      return { panHandlers: native.panHandlers };
    },
  };

  return { Animated: { Value: FakeValue }, PanResponder };
});

function readOffset(hook: { current: { offset: unknown } }): number {
  return (hook.current.offset as unknown as { read: () => number }).read();
}

type GestureState = { dx: number; dy: number };
type PanConfig = Record<string, (...args: never[]) => unknown>;

function panConfig(): PanConfig {
  if (native.config === null) {
    throw new Error("PanResponder was never wired by the hook");
  }

  return native.config;
}

function claimWith(state: GestureState): unknown {
  return panConfig().onMoveShouldSetPanResponderCapture?.(undefined as never, state as never);
}

function grant(): void {
  panConfig().onPanResponderGrant?.(undefined as never, undefined as never);
}

function move(state: GestureState): void {
  panConfig().onPanResponderMove?.(undefined as never, state as never);
}

function releasePan(state: GestureState): void {
  panConfig().onPanResponderRelease?.(undefined as never, state as never);
}

function terminate(): void {
  panConfig().onPanResponderTerminate?.(undefined as never, undefined as never);
}

function releaseCallbacks(): CarouselDragRelease {
  return { onSwipe: vi.fn(), onSettle: vi.fn() };
}

describe("useCarouselDrag (native)", () => {
  afterEach(() => {
    native.config = null;
    native.values = [];
    vi.useRealTimers();
  });

  function setup() {
    const release = releaseCallbacks();
    const { result } = renderHook(() => useCarouselDrag(release));

    return { release, result };
  }

  it("spreads the pan responder handlers and exposes a live offset value", () => {
    const { result } = setup();

    expect(result.current.handlers).toBe(native.panHandlers);
    expect(native.values).toHaveLength(1);
    expect(typeof (result.current.offset as { setValue: unknown }).setValue).toBe("function");
  });

  it("never claims on touch start so taps still reach the press layer", () => {
    setup();

    const claimsOnStart = panConfig().onStartShouldSetPanResponder as () => boolean;

    expect(claimsOnStart()).toBe(false);
  });

  it("claims the pan only after horizontal movement past the slop", () => {
    setup();

    expect(claimWith({ dx: 5, dy: 2 })).toBe(false);
    expect(claimWith({ dx: 10, dy: 2 })).toBe(false);
    expect(claimWith({ dx: 11, dy: 2 })).toBe(true);
    expect(claimWith({ dx: 20, dy: 40 })).toBe(false);
  });

  it("follows the drag by writing the live delta into the offset value", () => {
    const { result } = setup();

    act(() => {
      grant();
      move({ dx: -45, dy: 4 });
    });
    expect(readOffset(result)).toBe(-45);

    act(() => move({ dx: -120, dy: 4 }));
    expect(readOffset(result)).toBe(-120);
  });

  it("does not navigate while the finger keeps moving", () => {
    const { release } = setup();

    act(() => {
      grant();
      move({ dx: -45, dy: 4 });
      move({ dx: -120, dy: 4 });
    });

    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(release.onSettle).not.toHaveBeenCalled();
  });

  it("swipes next on release past the threshold and leaves the strip at the release delta", () => {
    const { release, result } = setup();

    act(() => {
      grant();
      move({ dx: -45, dy: 4 });
      releasePan({ dx: -45, dy: 4 });
    });

    expect(release.onSwipe).toHaveBeenCalledExactlyOnceWith("next", -45);
    expect(release.onSettle).not.toHaveBeenCalled();
    expect(result.current.swiped.current).toBe(true);
    expect(readOffset(result)).toBe(-45);
  });

  it("swipes previous on a rightward release", () => {
    const { release } = setup();

    act(() => {
      grant();
      releasePan({ dx: 45, dy: 2 });
    });

    expect(release.onSwipe).toHaveBeenCalledExactlyOnceWith("previous", 45);
  });

  it("settles without navigating on a release below the threshold", () => {
    const { release, result } = setup();

    act(() => {
      grant();
      releasePan({ dx: -30, dy: 2 });
    });

    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(release.onSettle).toHaveBeenCalledOnce();
    expect(result.current.swiped.current).toBe(false);
  });

  it("flags dragging while the pan is active and clears it on release", () => {
    const { result } = setup();

    expect(result.current.dragging).toBe(false);

    act(() => grant());
    expect(result.current.dragging).toBe(true);

    act(() => releasePan({ dx: -45, dy: 4 }));
    expect(result.current.dragging).toBe(false);
  });

  it("stops ignoring presses once the swipe suppression window elapses", () => {
    vi.useFakeTimers();
    const { result } = setup();

    act(() => {
      grant();
      releasePan({ dx: -45, dy: 4 });
    });
    expect(result.current.swiped.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(result.current.swiped.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.swiped.current).toBe(false);
  });

  it("restarts the suppression window when another swipe lands meanwhile", () => {
    vi.useFakeTimers();
    const { result } = setup();

    act(() => {
      grant();
      releasePan({ dx: -45, dy: 4 });
    });

    act(() => {
      vi.advanceTimersByTime(300);
      grant();
      releasePan({ dx: 45, dy: 4 });
    });

    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(result.current.swiped.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.swiped.current).toBe(false);
  });

  it("resets swiped and the offset on the next gesture's grant", () => {
    const { result } = setup();

    act(() => {
      grant();
      releasePan({ dx: -45, dy: 4 });
    });
    expect(result.current.swiped.current).toBe(true);

    act(() => grant());
    expect(result.current.swiped.current).toBe(false);
    expect(readOffset(result)).toBe(0);
  });

  it("settles the gesture when the pan is terminated mid-drag", () => {
    const { release, result } = setup();

    act(() => {
      grant();
      move({ dx: -45, dy: 4 });
      terminate();
    });

    expect(release.onSettle).toHaveBeenCalledOnce();
    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(result.current.dragging).toBe(false);
    expect(result.current.swiped.current).toBe(false);
  });

  it("uses the latest release callbacks when driving the first responder config after rerenders", () => {
    const first = releaseCallbacks();
    const second = releaseCallbacks();
    const { rerender } = renderHook((cb: CarouselDragRelease) => useCarouselDrag(cb), {
      initialProps: first,
    });

    // Production keeps only the first PanResponder (useRef), so the latest
    // callbacks must stay reachable from the first-responder config.
    const firstConfig = panConfig();

    rerender(second);

    act(() => {
      firstConfig.onPanResponderGrant?.(undefined as never, undefined as never);
      firstConfig.onPanResponderRelease?.(undefined as never, { dx: -45, dy: 4 } as never);
    });

    expect(second.onSwipe).toHaveBeenCalledExactlyOnceWith("next", -45);
    expect(first.onSwipe).not.toHaveBeenCalled();
  });
});
