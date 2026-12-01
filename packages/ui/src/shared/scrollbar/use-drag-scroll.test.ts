// @vitest-environment jsdom

import { useDragScroll } from "@aqui-suena/ui/shared/scrollbar/use-drag-scroll";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

type PointerLike = {
  nativeEvent: { button: number; clientX: number; clientY: number };
};

function pointerAt(x: number, y: number, button = 0): PointerLike {
  return { nativeEvent: { button, clientX: x, clientY: y } };
}

function clickEvent() {
  return { preventDefault: vi.fn(), stopPropagation: vi.fn() };
}

function setup(axis: "horizontal" | "vertical") {
  const { result } = renderHook(() => useDragScroll({ axis }));
  const node = document.createElement("div");

  act(() => {
    result.current.scrollRef.current = node;
  });

  return { result, node };
}

describe("useDragScroll", () => {
  afterEach(() => {
    cleanup();
  });

  it("pans horizontally following the pointer", () => {
    const { result, node } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(140, 12)));

    expect(node.scrollLeft).toBe(60);
    expect(result.current.dragging).toBe(true);
  });

  it("pans vertically following the pointer", () => {
    const { result, node } = setup("vertical");

    act(() => result.current.handlers.onPointerDown(pointerAt(10, 200)));
    act(() => result.current.handlers.onPointerMove(pointerAt(12, 140)));

    expect(node.scrollTop).toBe(60);
  });

  it("stops panning once the pointer is released", () => {
    const { result, node } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(140, 10)));
    act(() => result.current.handlers.onPointerUp(pointerAt(140, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(80, 10)));

    expect(node.scrollLeft).toBe(60);
    expect(result.current.dragging).toBe(false);
  });

  it("ignores drags started with a non-primary button", () => {
    const { result, node } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10, 2)));
    act(() => result.current.handlers.onPointerMove(pointerAt(140, 10)));

    expect(node.scrollLeft).toBe(0);
    expect(result.current.dragging).toBe(false);
  });

  it("ignores moves without an active gesture", () => {
    const { result, node } = setup("vertical");

    act(() => result.current.handlers.onPointerMove(pointerAt(10, 140)));

    expect(node.scrollTop).toBe(0);
  });

  it("suppresses the click that ends a real drag", () => {
    const { result } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(140, 10)));
    act(() => result.current.handlers.onPointerUp(pointerAt(140, 10)));

    const dragClick = clickEvent();
    act(() => result.current.handlers.onClickCapture(dragClick));
    expect(dragClick.preventDefault).toHaveBeenCalledOnce();
    expect(dragClick.stopPropagation).toHaveBeenCalledOnce();

    const nextClick = clickEvent();
    act(() => result.current.handlers.onClickCapture(nextClick));
    expect(nextClick.preventDefault).not.toHaveBeenCalled();
  });

  it("keeps the click after a tap without movement", () => {
    const { result } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerUp(pointerAt(200, 10)));

    const tapClick = clickEvent();
    act(() => result.current.handlers.onClickCapture(tapClick));
    expect(tapClick.preventDefault).not.toHaveBeenCalled();
  });

  it("keeps the click when the pointer only jitters inside the slop", () => {
    const { result, node } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(197, 10)));
    act(() => result.current.handlers.onPointerUp(pointerAt(197, 10)));

    expect(node.scrollLeft).toBe(3);

    const jitterClick = clickEvent();
    act(() => result.current.handlers.onClickCapture(jitterClick));
    expect(jitterClick.preventDefault).not.toHaveBeenCalled();
  });

  it("maps the vertical wheel to horizontal scroll", () => {
    const { result, node } = setup("horizontal");

    act(() => result.current.handlers.onWheel({ nativeEvent: { deltaY: 120 } }));
    act(() => result.current.handlers.onWheel({ nativeEvent: { deltaY: -40 } }));

    expect(node.scrollLeft).toBe(80);
  });

  it("keeps the wheel native on vertical lists", () => {
    const { result, node } = setup("vertical");

    act(() => result.current.handlers.onWheel({ nativeEvent: { deltaY: 120 } }));

    expect(node.scrollTop).toBe(0);
  });

  it("stops panning when the pointer leaves or the gesture is cancelled", () => {
    const { result } = setup("horizontal");

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(140, 10)));
    act(() => result.current.handlers.onPointerLeave(pointerAt(140, 10)));
    expect(result.current.dragging).toBe(false);

    act(() => result.current.handlers.onPointerDown(pointerAt(200, 10)));
    act(() => result.current.handlers.onPointerMove(pointerAt(150, 10)));
    act(() => result.current.handlers.onPointerCancel(pointerAt(150, 10)));
    expect(result.current.dragging).toBe(false);
  });
});
