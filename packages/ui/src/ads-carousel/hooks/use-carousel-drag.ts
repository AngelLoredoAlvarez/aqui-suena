import type { StripDirection } from "@aqui-suena/ui/ads-carousel/utils/strip-motion";
import { swipeDirection } from "@aqui-suena/ui/ads-carousel/utils/swipe-navigation";
import { useRef, useState } from "react";

type DragEvent = { nativeEvent: { clientX: number; clientY: number } };

export interface CarouselDragRelease {
  onSwipe: (direction: StripDirection, dx: number) => void;
  onSettle: () => void;
}

/**
 * Turns pointer drag gestures into release callbacks for the flyer strip. The
 * strip follows `offset` live while the finger moves; navigation is decided
 * once, on pointer up, by the shared `swipeDirection` threshold, so the strip
 * can continue the finger's motion into the committed slide (or spring back).
 * The `swiped` ref stays true after a navigating release until the next
 * pointer down, so the click that ends a drag never also opens the flyer.
 *
 * Both platform implementations expose the same
 * `{ dragging, swiped, offset, handlers }` contract; the native twin lives in
 * `use-carousel-drag.native.ts` and drives an Animated.Value as its offset.
 */
export function useCarouselDrag(release: CarouselDragRelease) {
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState(0);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const releaseRef = useRef(release);
  releaseRef.current = release;

  const handlePointerDown = (event: DragEvent): void => {
    swiped.current = false;
    dragStart.current = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
    setDragging(true);
    setOffset(0);
  };

  const handlePointerMove = (event: DragEvent): void => {
    const start = dragStart.current;

    if (start === null) return;

    setOffset(event.nativeEvent.clientX - start.x);
  };

  const finishGesture = (dx: number, dy: number): void => {
    const direction = swipeDirection(dx, dy);

    if (direction === null) {
      releaseRef.current.onSettle();

      return;
    }

    swiped.current = true;
    releaseRef.current.onSwipe(direction, dx);
  };

  const handlePointerUp = (event: DragEvent): void => {
    const start = dragStart.current;

    if (start !== null) {
      finishGesture(event.nativeEvent.clientX - start.x, event.nativeEvent.clientY - start.y);
    }

    stopDragging();
  };

  const stopDragging = (): void => {
    dragStart.current = null;
    setDragging(false);
    setOffset(0);
  };

  const settleGesture = (): void => {
    if (dragStart.current !== null) {
      releaseRef.current.onSettle();
    }

    stopDragging();
  };

  return {
    dragging,
    swiped,
    offset,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: settleGesture,
      onPointerLeave: settleGesture,
    },
  };
}
