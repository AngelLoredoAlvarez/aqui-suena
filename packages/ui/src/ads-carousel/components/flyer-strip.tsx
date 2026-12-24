import {
  type CarouselStripSlide,
  type FlyerStripMotion,
  slidesFor,
} from "@aqui-suena/ui/ads-carousel/components/flyer-strip-slots";
import { clampOffset } from "@aqui-suena/ui/ads-carousel/utils/strip-motion";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { useEffect, useRef, useState } from "react";
import { YStack } from "tamagui";

export type FlyerStripProps = {
  readonly items: readonly CarouselStripSlide[];
  readonly index: number;
  /** Panel width in px; 0 means unmeasured and only the current flyer renders. */
  readonly width: number;
  readonly dragging: boolean;
  readonly offset: number;
  readonly motion: FlyerStripMotion;
  readonly testIDPrefix?: string;
  readonly objectFit?: "cover" | "contain";
};

type MotionPhase = "drag" | "parked" | "settled";

// Mirrors the design system's quickLessBouncy preset (220ms, no bounce).
const STRIP_TRANSITION = "transform 220ms cubic-bezier(0.33, 1, 0.68, 1)";

/** The track transform source: the finger while dragging, the commit parking
 * frame, or rest. */
function trackOffsetFor(
  phase: MotionPhase,
  liveOffset: number,
  width: number,
  parkedFrom: number,
): number {
  if (phase === "drag") {
    return clampOffset(liveOffset, width);
  }

  if (phase === "parked") {
    return parkedFrom;
  }

  return 0;
}

/**
 * The flyer panel as a three-slide strip. While dragging, the track follows
 * the live offset with no transition, so the neighbor peeks under the finger.
 * A navigation parks the track at the commit offset for one frame (the slots
 * reframe with the new index), then settles to rest with the shared
 * quickLessBouncy timing; a rejected drag springs back the same way.
 */
export function FlyerStrip({
  items,
  index,
  width,
  dragging,
  offset,
  motion,
  testIDPrefix = "flyer-strip",
  objectFit = "contain",
}: FlyerStripProps) {
  const [phase, setPhase] = useState<MotionPhase>("settled");
  const [parkedFrom, setParkedFrom] = useState(0);
  const lastNonce = useRef(motion.nonce);

  useEffect(() => {
    if (dragging) {
      setPhase("drag");

      return;
    }

    if (motion.nonce === lastNonce.current) {
      return;
    }

    lastNonce.current = motion.nonce;

    if (motion.from === null) {
      setPhase("settled");

      return;
    }

    setParkedFrom(motion.from);
    setPhase("parked");
  }, [dragging, motion.nonce, motion.from]);

  useEffect(() => {
    if (phase !== "parked") {
      return;
    }

    const frame = requestAnimationFrame(() => setPhase("settled"));

    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const trackX = trackOffsetFor(phase, offset, width, parkedFrom);

  return (
    <YStack testID={testIDPrefix} position="absolute" inset={0}>
      {/* Raw DOM track: Tamagui filters web-shaped style transforms, and the
          strip needs a plain CSS transform it fully owns. */}
      <div
        data-testid={`${testIDPrefix}-track`}
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateX(${trackX}px)`,
          transition: phase === "settled" ? STRIP_TRANSITION : "none",
        }}
      >
        {slidesFor(items, index, width, testIDPrefix).map(({ testID, slot, item }) => (
          <YStack
            key={testID}
            testID={testID}
            position="absolute"
            t={0}
            b={0}
            {...(width > 0 ? { l: slot * width, width } : { l: 0, r: 0 })}
          >
            <OptimizedImage
              src={item.imageUrl}
              alt={item.alt}
              fill
              objectFit={objectFit}
              rounded={0}
              priority={slot === 0}
              draggable={false}
            />
          </YStack>
        ))}
      </div>
    </YStack>
  );
}
