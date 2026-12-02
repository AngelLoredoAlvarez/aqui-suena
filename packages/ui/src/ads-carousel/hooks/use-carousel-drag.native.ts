import type { CarouselDragRelease } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag";
import { swipeDirection } from "@aqui-suena/ui/ads-carousel/utils/swipe-navigation";
import { useEffect, useRef, useState } from "react";
import type { PanResponderGestureState } from "react-native";
import { Animated, PanResponder } from "react-native";

/** Distance a touch must travel horizontally before the pan steals the responder. */
const CLAIM_SLOP_PX = 10;

const SWIPE_PRESS_SUPPRESSION_MS = 350;

/**
 * Native twin of `use-carousel-drag.ts`. Web pointer events do not honor the
 * `clientX`/`clientY` contract on React Native, so the pan is built on
 * PanResponder with `pageX`-based gesture state instead. The responder is
 * claimed at the capture phase once the touch moves horizontally past the
 * slop, which steals the gesture from the press layer covering the flyer;
 * taps never claim anything and keep opening the lightbox. The strip follows
 * the shared `offset` Animated.Value on the UI thread while the finger
 * moves, and navigation is decided once, on release, by the shared
 * `swipeDirection` threshold so the strip can continue the finger's motion
 * (or spring back). The offset is intentionally not reset on release: the
 * strip animates from wherever the finger left it.
 */
export function useCarouselDrag(release: CarouselDragRelease) {
  const [dragging, setDragging] = useState(false);
  const [offset] = useState(() => new Animated.Value(0));
  const swiped = useRef(false);
  const suppression = useRef<ReturnType<typeof setTimeout> | null>(null);
  const releaseRef = useRef(release);
  releaseRef.current = release;

  function clearSuppression(): void {
    if (suppression.current !== null) {
      clearTimeout(suppression.current);
      suppression.current = null;
    }
  }

  function suppressPress(): void {
    clearSuppression();

    swiped.current = true;

    suppression.current = setTimeout(() => {
      swiped.current = false;
      suppression.current = null;
    }, SWIPE_PRESS_SUPPRESSION_MS);
  }

  function claimsSwipe(state: PanResponderGestureState): boolean {
    const dx = Math.abs(state.dx);

    return dx > CLAIM_SLOP_PX && dx > Math.abs(state.dy);
  }

  function endPan(): void {
    setDragging(false);
  }

  useEffect(() => clearSuppression, []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_event, state) => claimsSwipe(state),
      onPanResponderGrant: () => {
        clearSuppression();
        swiped.current = false;
        setDragging(true);
        offset.setValue(0);
      },
      onPanResponderMove: (_event, state) => {
        offset.setValue(state.dx);
      },
      onPanResponderRelease: (_event, state) => {
        const direction = swipeDirection(state.dx, state.dy);

        if (direction === null) {
          releaseRef.current.onSettle();
        } else {
          suppressPress();
          releaseRef.current.onSwipe(direction, state.dx);
        }

        endPan();
      },
      onPanResponderTerminate: () => {
        releaseRef.current.onSettle();
        endPan();
      },
    }),
  ).current;

  return { dragging, swiped, offset, handlers: panResponder.panHandlers };
}
