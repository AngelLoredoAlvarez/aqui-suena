import {
  type CarouselStripSlide,
  type FlyerStripMotion,
  slidesFor,
} from "@aqui-suena/ui/ads-carousel/components/flyer-strip-slots";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { YStack } from "tamagui";

export type FlyerStripProps = {
  readonly items: readonly CarouselStripSlide[];
  readonly index: number;
  /** Panel width in px; 0 means unmeasured and only the current flyer renders. */
  readonly width: number;
  readonly dragging: boolean;
  /** The drag hook's shared driver: written on the UI thread while dragging. */
  readonly offset: Animated.Value;
  readonly motion: FlyerStripMotion;
  readonly testIDPrefix?: string;
  readonly objectFit?: "cover" | "contain";
};

type SettleAnimation = { start: () => void; stop: () => void };

/**
 * Native twin of `flyer-strip.tsx`. The track binds the shared Animated.Value
 * so the finger-follow runs on the UI thread with no React re-renders; the
 * hook owns the drag writes, and this component owns the settle: a
 * navigation parks the value at the commit offset then eases to rest with
 * the quickLessBouncy timing (220ms, no bounce, like the web twin), while a
 * rejected drag eases back from wherever the finger left it. A new drag
 * stops a running settle so the animation never fights the finger.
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
  const lastNonce = useRef(motion.nonce);
  const settle = useRef<SettleAnimation | null>(null);

  useEffect(() => {
    if (!dragging) {
      return;
    }

    settle.current?.stop();
    settle.current = null;
  }, [dragging]);

  useEffect(() => {
    if (motion.nonce === lastNonce.current) {
      return;
    }

    lastNonce.current = motion.nonce;

    if (motion.from !== null) {
      offset.setValue(motion.from);
    }

    settle.current?.stop();

    const animation = Animated.timing(offset, {
      toValue: 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    settle.current = animation;

    animation.start();
  }, [motion.nonce, motion.from, offset]);

  return (
    <YStack testID={testIDPrefix} position="absolute" inset={0}>
      <Animated.View
        testID={`${testIDPrefix}-track`}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          transform: [{ translateX: offset }],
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
      </Animated.View>
    </YStack>
  );
}
