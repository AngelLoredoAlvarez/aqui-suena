import type { AdsCarouselItem } from "@aqui-suena/api/client";
import {
  ContactActions,
  ContactRow,
  FlyerNavButton,
} from "@aqui-suena/ui/ads-carousel/components/carousel-parts";
import { FlyerStrip } from "@aqui-suena/ui/ads-carousel/components/flyer-strip";
import type { FlyerStripMotion } from "@aqui-suena/ui/ads-carousel/components/flyer-strip-slots";
import { useCarouselDrag } from "@aqui-suena/ui/ads-carousel/hooks/use-carousel-drag";
import { composeMeta } from "@aqui-suena/ui/ads-carousel/utils/compose-meta";
import { formatSchedule } from "@aqui-suena/ui/ads-carousel/utils/format-schedule";
import {
  getResponsiveCarouselMaxW,
  getResponsiveFlyerWidth,
} from "@aqui-suena/ui/ads-carousel/utils/responsive";
import {
  commitOffset,
  enterOffset,
  type StripDirection,
} from "@aqui-suena/ui/ads-carousel/utils/strip-motion";
import { FlyerLightbox } from "@aqui-suena/ui/flyer-lightbox/flyer-lightbox";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useImagePrefetch } from "@aqui-suena/ui/optimized-image/use-image-prefetch";
import { Icon } from "@aqui-suena/ui/shared";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { callUrl, mapsUrl, whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
import { fitNameFontSize } from "@aqui-suena/ui/shared/utils/fit-name-font-size";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import {
  Button,
  type GetRef,
  isWeb,
  Paragraph,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";

export type { AdsCarouselItem } from "@aqui-suena/api/client";

export type AdsCarouselProps = {
  readonly items?: readonly AdsCarouselItem[];
  readonly autoAdvanceMs?: number;
  readonly onOpenBusiness?: (businessId: string) => void;
};

const DEFAULT_AUTO_ADVANCE_MS = 5000;

function AdsCarouselPlaceholder({ maxW }: { maxW: number | undefined }) {
  const { dictionary } = useLocale();

  return (
    <YStack
      testID="ads-carousel-placeholder"
      aria-label={dictionary.advertisements}
      width="100%"
      maxW={maxW}
      items="center"
      justify="center"
      gap={12}
      p={24}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={28}
    >
      <Paragraph text="center" fontWeight="700" fontSize={22}>
        {dictionary.noSponsoredBusinesses}
      </Paragraph>
      <Paragraph text="center" color="muted" fontSize={14}>
        {dictionary.noSponsoredBusinessesHint}
      </Paragraph>
    </YStack>
  );
}

function AdsCarouselDetails({
  item,
  isWide,
  nameFontSize,
  meta,
  schedule,
  onOpenBusiness,
}: {
  item: AdsCarouselItem;
  isWide: boolean;
  nameFontSize: number;
  meta: string;
  schedule: string;
  onOpenBusiness?: (businessId: string) => void;
}) {
  const { dictionary } = useLocale();
  const scrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const hoverRef = useRef<TamaguiElement>(null);
  const scrollbar = useHoverScrollbar({
    scrollRef,
    hoverRef,
    orientation: "vertical",
    enabled: isWeb && isWide,
  });
  const [detailsWidth, setDetailsWidth] = useState<number>();
  const nameWidth = detailsWidth === undefined || detailsWidth <= 0 ? undefined : detailsWidth - 48;
  const showsBusinessCta = item.plan === "trades" || item.plan === "commerce";
  const displayedNameFontSize = isWide
    ? fitNameFontSize(item.name, nameWidth, nameFontSize)
    : nameFontSize;
  const nameLineHeight = Math.round(displayedNameFontSize * 1.2);

  return (
    <YStack
      flex={isWide ? 1 : undefined}
      minH={isWide ? 0 : undefined}
      p={isWide ? 24 : 16}
      gap={6}
      onLayout={
        isWide
          ? (event: LayoutChangeEvent) => setDetailsWidth(event.nativeEvent.layout.width)
          : undefined
      }
    >
      <Text
        testID="ads-carousel-business-name"
        color="text"
        fontWeight="700"
        fontSize={displayedNameFontSize}
        numberOfLines={1}
        style={{ height: nameLineHeight + 16 }}
      >
        {item.name}
      </Text>
      <Paragraph color="muted" fontSize={14} style={{ flexGrow: 0, flexShrink: 0 }}>
        {meta}
      </Paragraph>
      {isWide ? (
        <>
          {isWeb ? (
            <YStack
              ref={hoverRef}
              testID="ads-carousel-details-scroll-area"
              position="relative"
              style={{ flexGrow: 1, flexShrink: 1, paddingRight: 8 }}
              minH={0}
              width="100%"
              mt={8}
            >
              <ScrollView
                ref={scrollRef}
                testID="ads-carousel-details-scroll"
                className="hide-native-scrollbar"
                flex={1}
                minH={0}
                width="100%"
                showsVerticalScrollIndicator={false}
              >
                <YStack width="100%">
                  {item.phone ? (
                    <ContactRow
                      label={dictionary.phone}
                      value={item.phone}
                      onPress={() => {
                        const url = callUrl(item.phone ?? null);
                        if (url !== null) openExternal(url);
                      }}
                    />
                  ) : null}
                  {item.phone ? (
                    <ContactRow
                      label={dictionary.whatsapp}
                      value={item.phone}
                      onPress={() => {
                        const url = whatsappUrl(item.phone ?? null);
                        if (url !== null) openExternal(url);
                      }}
                    />
                  ) : null}
                  {item.address ? (
                    <ContactRow
                      label={dictionary.address}
                      value={item.address}
                      onPress={() => {
                        const url = mapsUrl(item.address ?? null);
                        if (url !== null) openExternal(url);
                      }}
                    />
                  ) : null}
                  {schedule ? <ContactRow label={dictionary.schedule} value={schedule} /> : null}
                </YStack>
              </ScrollView>
              <ScrollbarThumb
                testID="ads-carousel-details-scroll-thumb"
                orientation="vertical"
                geometry={scrollbar.geometry}
                visible={scrollbar.visible}
                dragging={scrollbar.dragging}
                thumbRef={scrollbar.thumbRef}
              />
            </YStack>
          ) : (
            <ScrollView
              testID="ads-carousel-details-scroll"
              flex={1}
              minH={0}
              width="100%"
              mt={8}
              showsVerticalScrollIndicator={false}
            >
              <YStack width="100%">
                {item.phone ? (
                  <ContactRow
                    label={dictionary.phone}
                    value={item.phone}
                    onPress={() => {
                      const url = callUrl(item.phone ?? null);
                      if (url !== null) openExternal(url);
                    }}
                  />
                ) : null}
                {item.phone ? (
                  <ContactRow
                    label={dictionary.whatsapp}
                    value={item.phone}
                    onPress={() => {
                      const url = whatsappUrl(item.phone ?? null);
                      if (url !== null) openExternal(url);
                    }}
                  />
                ) : null}
                {item.address ? (
                  <ContactRow
                    label={dictionary.address}
                    value={item.address}
                    onPress={() => {
                      const url = mapsUrl(item.address ?? null);
                      if (url !== null) openExternal(url);
                    }}
                  />
                ) : null}
                {schedule ? <ContactRow label={dictionary.schedule} value={schedule} /> : null}
              </YStack>
            </ScrollView>
          )}
          {showsBusinessCta ? (
            <Button
              testID="ads-carousel-view-business"
              type="button"
              mt={8}
              rounded={999}
              bg="surface2"
              minH={48}
              px={18}
              gap={8}
              items="center"
              self="flex-start"
              shrink={0}
              onPress={() => onOpenBusiness?.(item.id)}
            >
              <Text color="text" fontWeight="700" fontSize={14}>
                {dictionary.viewBusiness}
              </Text>
              <Icon name="arrow-right" size={18} tone="text" />
            </Button>
          ) : null}
          <ContactActions phone={item.phone} address={item.address} />
        </>
      ) : (
        <Button
          testID="ads-carousel-view-business"
          type="button"
          mt={8}
          rounded={999}
          bg="accent"
          color="onAccent"
          fontWeight="700"
          fontSize={15}
          minH={52}
          px={22}
          gap={8}
          items="center"
          self="flex-start"
          onPress={() => onOpenBusiness?.(item.id)}
        >
          <Text color="onAccent" fontWeight="700" fontSize={15}>
            {dictionary.viewBusiness}
          </Text>
          <Icon name="arrow-right" size={18} tone="onAccent" />
        </Button>
      )}
    </YStack>
  );
}

export function AdsCarousel({
  items = [],
  autoAdvanceMs = DEFAULT_AUTO_ADVANCE_MS,
  onOpenBusiness,
}: AdsCarouselProps) {
  const media = useMedia();
  const { dictionary } = useLocale();
  const maxW = getResponsiveCarouselMaxW(media);
  const flyerWidth = getResponsiveFlyerWidth(media);
  const isWide = flyerWidth !== undefined;

  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [openFlyer, setOpenFlyer] = useState<AdsCarouselItem | null>(null);
  const [panelWidth, setPanelWidth] = useState(0);
  const [motion, setMotion] = useState<FlyerStripMotion>({ nonce: 0, from: null });

  const hasItems = items.length > 0;
  const safeIndex = hasItems ? index % items.length : 0;

  /** One motion machine for every navigation source (drag, buttons, timer). */
  const navigate = useCallback(
    (direction: StripDirection, from: number | null): void => {
      if (!hasItems) return;

      const step = direction === "next" ? 1 : -1;

      setIndex((i) => (((i + step) % items.length) + items.length) % items.length);
      setMotion((current) => ({ nonce: current.nonce + 1, from }));
    },
    [hasItems, items.length],
  );

  const advance = useCallback(() => {
    navigate("next", enterOffset("next", panelWidth));
  }, [navigate, panelWidth]);

  const goPrevious = (): void => navigate("previous", enterOffset("previous", panelWidth));
  const goNext = (): void => navigate("next", enterOffset("next", panelWidth));

  const handleSwipe = (direction: StripDirection, dx: number): void => {
    navigate(direction, commitOffset(dx, direction, panelWidth));
  };

  const handleSettle = (): void => {
    setMotion((current) => ({ nonce: current.nonce + 1, from: null }));
  };

  const closeFlyer = useCallback(() => {
    setOpenFlyer(null);
  }, []);

  const { dragging, swiped, offset, handlers } = useCarouselDrag({
    onSwipe: handleSwipe,
    onSettle: handleSettle,
  });

  const isPaused = hovered || dragging || openFlyer !== null;

  useEffect(() => {
    if (!hasItems || isPaused) return;
    const id = setInterval(advance, autoAdvanceMs);
    return () => clearInterval(id);
  }, [hasItems, isPaused, autoAdvanceMs, advance, safeIndex]);

  const nearbyImageUrls = hasItems
    ? [
        ...new Set([
          items[(safeIndex + 1) % items.length]?.imageUrl,
          items[(safeIndex - 1 + items.length) % items.length]?.imageUrl,
        ]),
      ].filter((url): url is string => url !== undefined)
    : [];

  useImagePrefetch(nearbyImageUrls);

  if (!hasItems) {
    return <AdsCarouselPlaceholder maxW={maxW} />;
  }

  const current = items[safeIndex];
  if (!current) {
    return null;
  }

  const flyerW = flyerWidth ?? maxW;

  const groupLabel = dictionary.adGroupLabel(safeIndex + 1, items.length);

  const meta = composeMeta(
    {
      category: dictionary.category(current.category),
      opensLabel: current.opensAt ? dictionary.opensAt(current.opensAt) : undefined,
    },
    { isWide },
  );

  const statusLabel = current.isOpen ? dictionary.open : dictionary.closed;

  const statusColor = current.isOpen ? "ok" : "error";

  const schedule = current.hours ? formatSchedule(current.hours, dictionary.weekdays) : "";

  let nameFontSize = 22;

  if (media.xl) {
    nameFontSize = 26;
  } else if (isWide) {
    nameFontSize = 24;
  }

  return (
    <>
      <YStack
        testID="ads-carousel"
        aria-label={dictionary.advertisements}
        width="100%"
        maxW={maxW}
        flex={1}
        flexDirection={isWide ? "row" : "column"}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        overflow="hidden"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        onTouchStart={() => setHovered(true)}
        onTouchEnd={() => setHovered(false)}
        onTouchCancel={() => setHovered(false)}
        style={isWeb ? { touchAction: "pan-y" } : undefined}
        {...handlers}
      >
        <YStack
          testID="ads-carousel-flyer"
          role="group"
          aria-label={groupLabel}
          position="relative"
          overflow="hidden"
          width={isWide ? flyerW : undefined}
          shrink={isWide ? 0 : undefined}
          flex={isWide ? undefined : 1}
          onLayout={(event: LayoutChangeEvent) => setPanelWidth(event.nativeEvent.layout.width)}
        >
          <FlyerStrip
            items={items}
            index={safeIndex}
            width={panelWidth}
            dragging={dragging}
            offset={offset}
            motion={motion}
          />
          <Button
            testID="ads-carousel-open-flyer"
            type="button"
            aria-label={dictionary.openFlyer}
            onPress={() => {
              if (swiped.current) {
                return;
              }

              setOpenFlyer(current);
            }}
            position="absolute"
            t={0}
            l={0}
            r={0}
            b={0}
            p={0}
            bg="transparent"
            borderWidth={0}
            rounded={0}
            z={1}
          />
          <XStack position="absolute" r={12} t={12} z={2} gap={8} items="center">
            {current.delivery ? (
              <XStack
                testID="ads-carousel-delivery-badge"
                gap={6}
                items="center"
                rounded={999}
                py={4}
                px={10}
                bg="surface"
                borderWidth={1}
                borderColor="borderColor"
              >
                <Icon name="home" size={14} tone="accent" />
                <Paragraph fontSize={12} fontWeight="700" color="text">
                  {dictionary.deliveryBadge}
                </Paragraph>
              </XStack>
            ) : null}
            <YStack
              rounded={999}
              py={4}
              px={10}
              bg="surface"
              borderWidth={1}
              borderColor="borderColor"
            >
              <Paragraph fontSize={12} fontWeight="700" color={statusColor}>
                {statusLabel}
              </Paragraph>
            </YStack>
          </XStack>
          {items.length > 1 ? (
            <>
              <FlyerNavButton
                direction="previous"
                label={dictionary.previousAd}
                onPress={goPrevious}
              />
              <FlyerNavButton direction="next" label={dictionary.nextAd} onPress={goNext} />
            </>
          ) : null}
        </YStack>
        <AdsCarouselDetails
          item={current}
          isWide={isWide}
          nameFontSize={nameFontSize}
          meta={meta}
          schedule={schedule}
          onOpenBusiness={onOpenBusiness}
        />
      </YStack>
      {/* Outside the drag surface: modal fibers keep this component as their
          ancestry, so the capture-phase pan would steal the lightbox gestures. */}
      <FlyerLightbox item={openFlyer} onClose={closeFlyer} />
    </>
  );
}
