// @vitest-environment jsdom

import { useCarouselDrag } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

function eventAt(x: number, y: number) {
  return { nativeEvent: { clientX: x, clientY: y } };
}

function releaseCallbacks() {
  return { onSwipe: vi.fn(), onSettle: vi.fn() };
}

describe("useCarouselDrag", () => {
  function setup() {
    const release = releaseCallbacks();
    const { result } = renderHook(() => useCarouselDrag(release));
    return { release, result };
  }

  it("exposes the pointer handlers to spread on the carousel root", () => {
    const { result } = setup();

    expect(result.current.handlers).toMatchObject({
      onPointerDown: expect.any(Function),
      onPointerMove: expect.any(Function),
      onPointerUp: expect.any(Function),
      onPointerCancel: expect.any(Function),
      onPointerLeave: expect.any(Function),
    });
  });

  it("follows the drag with a live offset while the pointer moves", () => {
    const { result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerMove(eventAt(140, 122)));
    expect(result.current.offset).toBe(-60);

    act(() => result.current.handlers.onPointerMove(eventAt(180, 122)));
    expect(result.current.offset).toBe(-20);
  });

  it("resets the offset when the gesture ends", () => {
    const { result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerMove(eventAt(140, 122)));
    act(() => result.current.handlers.onPointerUp(eventAt(140, 122)));

    expect(result.current.offset).toBe(0);
  });

  it("does not navigate while the finger keeps moving", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerMove(eventAt(80, 124)));

    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(release.onSettle).not.toHaveBeenCalled();
  });

  it("swipes next on release when the drag crossed the threshold leftward", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerMove(eventAt(80, 124)));
    act(() => result.current.handlers.onPointerUp(eventAt(80, 124)));

    expect(release.onSwipe).toHaveBeenCalledExactlyOnceWith("next", -120);
    expect(release.onSettle).not.toHaveBeenCalled();
  });

  it("swipes previous on a rightward release", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerUp(eventAt(320, 116)));

    expect(release.onSwipe).toHaveBeenCalledExactlyOnceWith("previous", 120);
  });

  it("settles without navigating on a release below the threshold", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerUp(eventAt(170, 122)));

    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(release.onSettle).toHaveBeenCalledOnce();
    expect(result.current.swiped.current).toBe(false);
  });

  it("settles without navigating on a mostly vertical release", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerUp(eventAt(120, 240)));

    expect(release.onSwipe).not.toHaveBeenCalled();
    expect(release.onSettle).toHaveBeenCalledOnce();
  });

  it("evaluates the swipe exactly once per gesture", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerMove(eventAt(150, 122)));
    act(() => result.current.handlers.onPointerMove(eventAt(80, 124)));
    act(() => result.current.handlers.onPointerUp(eventAt(80, 124)));

    expect(release.onSwipe).toHaveBeenCalledOnce();
  });

  it("flags dragging during the gesture and clears it on pointer up", () => {
    const { result } = setup();

    expect(result.current.dragging).toBe(false);
    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    expect(result.current.dragging).toBe(true);
    act(() => result.current.handlers.onPointerUp(eventAt(200, 120)));
    expect(result.current.dragging).toBe(false);
  });

  it("keeps swiped set after the swipe so the ending click never opens the flyer", () => {
    const { result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerUp(eventAt(80, 124)));
    expect(result.current.swiped.current).toBe(true);

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    expect(result.current.swiped.current).toBe(false);
  });

  it("cancel and leave settle the gesture without navigating", () => {
    const { release, result } = setup();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerCancel());
    expect(result.current.dragging).toBe(false);
    expect(release.onSettle).toHaveBeenCalledOnce();

    release.onSettle.mockClear();

    act(() => result.current.handlers.onPointerDown(eventAt(200, 120)));
    act(() => result.current.handlers.onPointerLeave());
    expect(result.current.dragging).toBe(false);
    expect(release.onSettle).toHaveBeenCalledOnce();

    expect(release.onSwipe).not.toHaveBeenCalled();
  });
});
