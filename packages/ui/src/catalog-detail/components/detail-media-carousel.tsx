import { FlyerNavButton } from "@aqui-suena/ui/ads-carousel/components/carousel-parts";
import { FlyerStrip } from "@aqui-suena/ui/ads-carousel/components/flyer-strip";
import type { FlyerStripMotion } from "@aqui-suena/ui/ads-carousel/components/flyer-strip-slots";
import { useCarouselDrag } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag";
import {
  commitOffset,
  enterOffset,
  type StripDirection,
} from "@aqui-suena/ui/ads-carousel/utils/strip-motion";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon, type IconName } from "@aqui-suena/ui/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Button, XStack, YStack } from "tamagui";

export type DetailMediaItem = {
  readonly id: string;
  readonly url: string;
};

export type DetailMediaCarouselProps = {
  readonly items: readonly DetailMediaItem[];
  readonly alt: string;
  readonly placeholderIcon: IconName;
  readonly rounded?: number;
  readonly testIDPrefix: string;
};

export function DetailMediaCarousel({
  items,
  alt,
  placeholderIcon,
  rounded = 0,
  testIDPrefix,
}: DetailMediaCarouselProps) {
  const { dictionary } = useLocale();
  const [index, setIndex] = useState(0);
  const [panelWidth, setPanelWidth] = useState(0);
  const [motion, setMotion] = useState<FlyerStripMotion>({ nonce: 0, from: null });
  const count = items.length;
  const itemsKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    setIndex(0);
    setMotion((current) => ({ nonce: current.nonce + 1, from: null }));
  }, [itemsKey]);

  const safeIndex = count === 0 ? 0 : index % count;

  const navigate = useCallback(
    (direction: StripDirection, from: number | null): void => {
      if (count <= 1) return;

      const step = direction === "next" ? 1 : -1;

      setIndex((current) => (((current + step) % count) + count) % count);
      setMotion((current) => ({ nonce: current.nonce + 1, from }));
    },
    [count],
  );

  const goPrevious = (): void => navigate("previous", enterOffset("previous", panelWidth));

  const goNext = (): void => navigate("next", enterOffset("next", panelWidth));

  const handleSwipe = (direction: StripDirection, dx: number): void => {
    navigate(direction, commitOffset(dx, direction, panelWidth));
  };

  const handleSettle = (): void => {
    setMotion((current) => ({ nonce: current.nonce + 1, from: null }));
  };

  const { dragging, offset, handlers } = useCarouselDrag({
    onSwipe: handleSwipe,
    onSettle: handleSettle,
  });

  const slides = useMemo(
    () =>
      items.map((item) => ({
        imageUrl: item.url,
        alt,
      })),
    [alt, items],
  );

  const handleLayout = (event: LayoutChangeEvent): void => {
    const width = Math.round(event.nativeEvent.layout.width);

    if (width <= 0) return;

    setPanelWidth((current) => (current === width ? current : width));
  };

  const goTo = (target: number): void => {
    if (target === safeIndex) return;

    setIndex(target);
    setMotion((current) => ({ nonce: current.nonce + 1, from: null }));
  };

  if (count === 0) {
    return (
      <YStack
        testID={`${testIDPrefix}-carousel`}
        position="absolute"
        t={0}
        l={0}
        r={0}
        b={0}
        rounded={rounded}
        overflow="hidden"
        bg="surface2"
        items="center"
        justify="center"
      >
        <Icon name={placeholderIcon} size={40} tone="muted" />
      </YStack>
    );
  }

  return (
    <YStack
      testID={`${testIDPrefix}-carousel`}
      position="absolute"
      t={0}
      l={0}
      r={0}
      b={0}
      rounded={rounded}
      overflow="hidden"
      onLayout={handleLayout}
      {...handlers}
    >
      <FlyerStrip
        items={slides}
        index={safeIndex}
        width={panelWidth}
        dragging={dragging}
        offset={offset}
        motion={motion}
        testIDPrefix={`${testIDPrefix}-strip`}
        objectFit="cover"
      />
      {count > 1 ? (
        <>
          <FlyerNavButton
            direction="previous"
            label={dictionary.previousImage}
            onPress={goPrevious}
            testID={`${testIDPrefix}-previous`}
          />
          <FlyerNavButton
            direction="next"
            label={dictionary.nextImage}
            onPress={goNext}
            testID={`${testIDPrefix}-next`}
          />
          <XStack position="absolute" b={12} l={0} r={0} justify="center" z={2}>
            <XStack
              bg="surface"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              px={4}
              py={2}
              gap={2}
              items="center"
            >
              {items.map((item, itemIndex) => {
                const active = itemIndex === safeIndex;

                return (
                  <Button
                    key={item.id}
                    testID={`${testIDPrefix}-dot-${itemIndex + 1}`}
                    type="button"
                    aria-label={dictionary.showImage(itemIndex + 1, count)}
                    onPress={() => goTo(itemIndex)}
                    width={24}
                    height={24}
                    minH={0}
                    minW={0}
                    p={0}
                    bg="transparent"
                    borderWidth={0}
                    rounded={999}
                    items="center"
                    justify="center"
                  >
                    <YStack
                      width={active ? 16 : 8}
                      height={8}
                      rounded={999}
                      bg={active ? "accent" : "muted"}
                      opacity={active ? 1 : 0.5}
                    />
                  </Button>
                );
              })}
            </XStack>
          </XStack>
        </>
      ) : null}
    </YStack>
  );
}
