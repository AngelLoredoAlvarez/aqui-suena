import { asDomElement } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useRef, useState } from "react";

export type DragScrollAxis = "horizontal" | "vertical";

type PointerLike = {
  readonly nativeEvent: { button: number; clientX: number; clientY: number };
};
type ClickLike = { preventDefault: () => void; stopPropagation: () => void };
type WheelLike = { readonly nativeEvent: { deltaY: number } };

/** Pointer jitter below this distance still counts as a tap, not a drag. */
const CLICK_SLOP_PX = 5;

/**
 * Web pointer-drag panning for a scrollable list: the content follows the
 * pointer from its first move (native lists already drag on touch), the
 * position holds wherever the release lands, and the click that ends a real
 * drag is swallowed so panning never selects a chip or card by accident.
 */
export function useDragScroll({ axis }: { axis: DragScrollAxis }) {
  const scrollRef = useRef<unknown>(null);
  const gesture = useRef<{ pointer: number; scroll: number } | null>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (event: PointerLike): void => {
    if (event.nativeEvent.button !== 0) return;

    const node = asDomElement(scrollRef.current);

    if (node === null) return;

    gesture.current = {
      pointer: axis === "horizontal" ? event.nativeEvent.clientX : event.nativeEvent.clientY,
      scroll: axis === "horizontal" ? node.scrollLeft : node.scrollTop,
    };
    dragged.current = false;
  };

  const handlePointerMove = (event: PointerLike): void => {
    const active = gesture.current;

    if (active === null) return;

    const node = asDomElement(scrollRef.current);

    if (node === null) return;

    const pointer = axis === "horizontal" ? event.nativeEvent.clientX : event.nativeEvent.clientY;
    const next = active.scroll - (pointer - active.pointer);

    if (axis === "horizontal") {
      node.scrollLeft = next;
    } else {
      node.scrollTop = next;
    }

    dragged.current = Math.abs(pointer - active.pointer) > CLICK_SLOP_PX;

    if (!dragging) {
      setDragging(true);
    }
  };

  const stopPanning = (_event?: PointerLike): void => {
    gesture.current = null;
    setDragging(false);
  };

  const handleClickCapture = (event: ClickLike): void => {
    if (!dragged.current) return;

    event.preventDefault();
    event.stopPropagation();
    dragged.current = false;
  };

  const handleWheel = (event: WheelLike): void => {
    // Vertical lists already wheel-scroll natively; a horizontal list gets
    // the vertical wheel mapped onto it, where the browser only helps with
    // Shift held.
    if (axis !== "horizontal") return;

    const node = asDomElement(scrollRef.current);

    if (node === null) return;

    node.scrollLeft += event.nativeEvent.deltaY;
  };

  return {
    scrollRef,
    dragging,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: stopPanning,
      onPointerLeave: stopPanning,
      onPointerCancel: stopPanning,
      onWheel: handleWheel,
      onClickCapture: handleClickCapture,
    },
  };
}
