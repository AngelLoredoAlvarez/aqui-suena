import type {
  BusinessDetailView as Business,
  HourView,
  PhotoView,
  ProductView,
} from "@aqui-suena/api/client";
import { useViewportHeight } from "@aqui-suena/ui/business-detail/hooks/use-viewport-height";
import {
  businessPhoto,
  callUrl,
  formatMoney,
  hourLines,
  mapsUrl,
  productPhoto,
  whatsappUrl,
} from "@aqui-suena/ui/business-detail/utils/format";
import { useLocale } from "@aqui-suena/ui/i18n";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { useRef } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";
export type BusinessDetailVariant = "web" | "mobile";

export type BusinessDetailViewProps = {
  variant: BusinessDetailVariant;
  business: Business;
  hours: readonly HourView[];
  products: readonly ProductView[];
  photos: readonly PhotoView[];
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenProducts?: () => void;
  onReport?: () => void;
};

function Placeholder({ height, rounded }: { height: number; rounded: number }) {
  return (
    <YStack height={height} bg="surface2" rounded={rounded} items="center" justify="center">
      <Icon name="store" size={36} tone="muted" />
    </YStack>
  );
}

function ContactRow({
  icon,
  label,
  value,
  testID,
  showIcon,
  minH,
}: {
  icon: "phone" | "message-circle" | "map-pin";
  label: string;
  value: string;
  testID: string;
  showIcon: boolean;
  minH: number;
}) {
  return (
    <YStack
      testID={testID}
      minH={minH}
      py={10}
      gap={12}
      flexDirection="row"
      items="center"
      borderBottomWidth={1}
      borderColor="borderColor"
    >
      {showIcon ? (
        <YStack
          width={36}
          height={36}
          shrink={0}
          bg="surface2"
          rounded={999}
          items="center"
          justify="center"
        >
          <Icon name={icon} size={20} tone="accent" />
        </YStack>
      ) : null}
      <YStack flex={1} minW={0} gap={2}>
        <XStack width="100%" minW={0}>
          <FittedText text={label} maxFontSize={12} minFontSize={9} color="muted" />
        </XStack>
        <XStack width="100%" minW={0}>
          <FittedText text={value} maxFontSize={14} minFontSize={9} color="text" fontWeight="700" />
        </XStack>
      </YStack>
    </YStack>
  );
}

function Badge({ label, tone }: { label: string; tone: "ok" | "muted" }) {
  return (
    <Text
      color={tone === "ok" ? "ok" : "muted"}
      fontSize={12}
      fontWeight="700"
      borderWidth={1}
      borderColor="borderColor"
      rounded={999}
      px={10}
      py={4}
      shrink={0}
    >
      {label}
    </Text>
  );
}

export function ProductRow({
  product,
  photo,
  onPress,
  showDescription,
}: {
  product: ProductView;
  photo: PhotoView | null;
  onPress: () => void;
  showDescription: boolean;
}) {
  const media = useMedia();
  let minH = media.xl ? 88 : 76;

  if (showDescription) {
    minH = 92;
  }

  return (
    <Button
      testID={`business-detail-product-${product.id}`}
      type="button"
      minH={minH}
      p={8}
      gap={12}
      items="center"
      justify="flex-start"
      bg="transparent"
      borderWidth={0}
      borderBottomWidth={1}
      borderColor="borderColor"
      rounded={0}
      onPress={onPress}
    >
      <YStack
        width={showDescription ? 72 : 56}
        height={showDescription ? 72 : 56}
        shrink={0}
        rounded={14}
        overflow="hidden"
      >
        {photo?.url ? (
          <OptimizedImage src={photo.url} alt={product.name} fill objectFit="cover" rounded={14} />
        ) : (
          <Placeholder height={showDescription ? 72 : 56} rounded={14} />
        )}
      </YStack>
      <YStack flex={1} minW={0} gap={2} items="flex-start">
        <XStack width="100%" minW={0}>
          <FittedText
            text={product.name}
            maxFontSize={media.xl ? 15 : 14}
            minFontSize={10}
            color="text"
            fontWeight="700"
          />
        </XStack>
        {showDescription && product.description ? (
          <Text
            color="muted"
            fontSize={13}
            lineHeight={1.35}
            numberOfLines={2}
            style={{ textAlign: "left" }}
          >
            {product.description}
          </Text>
        ) : null}
      </YStack>
      <Text color="text" fontWeight="700" fontSize={media.xl ? 15 : 14}>
        {formatMoney(product.price)}
      </Text>
      <Icon name="chevron-right" size={18} tone="muted" />
    </Button>
  );
}

export function BusinessDetailView({
  variant,
  business,
  hours,
  products,
  photos,
  onBack,
  onOpenProduct,
  onOpenProducts,
  onReport,
}: BusinessDetailViewProps) {
  const { dictionary } = useLocale();
  const media = useMedia();
  const height = useViewportHeight();
  const hero = businessPhoto(photos);
  const isWebLayout = variant === "web";
  const isXl = media.xl;
  const compact = isWebLayout && isXl && height > 0 && height < 840;
  const hasProducts = products.length > 0;
  const call = callUrl(business.phone);
  const wa = whatsappUrl(business.phone);
  const maps = mapsUrl(business.address);

  let heroHeight = 100;

  if (isXl && !compact) {
    heroHeight = 220;
  }

  const cardPadding = isXl && !compact ? 20 : 16;
  const contentGap = isXl && !compact ? 10 : 8;
  const layoutGap = isXl && !compact ? 20 : 12;
  const layoutPaddingX = isXl && !compact ? 24 : 12;
  const layoutPaddingTop = isXl && !compact ? 20 : 12;

  const contactScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const contactHoverRef = useRef<TamaguiElement>(null);
  const contactWebScrollbar = useHoverScrollbar({
    scrollRef: contactScrollRef,
    hoverRef: contactHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const contactNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });
  const contactScrollbar = isWeb ? contactWebScrollbar : contactNativeScrollbar;
  const productsScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const productsHoverRef = useRef<TamaguiElement>(null);
  const productsWebScrollbar = useHoverScrollbar({
    scrollRef: productsScrollRef,
    hoverRef: productsHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const productsNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });
  const productsScrollbar = isWeb ? productsWebScrollbar : productsNativeScrollbar;

  let cardWidth: number | "100%" = "100%";
  let cardMaxW: number | undefined;

  if (hasProducts) {
    cardWidth = isXl ? 480 : 380;
  } else {
    cardMaxW = isXl ? 560 : 480;
  }

  const contact = (
    <>
      {business.phone !== null ? (
        <ContactRow
          testID="business-detail-phone"
          icon="phone"
          label={dictionary.phone}
          value={business.phone}
          showIcon={!isWebLayout}
          minH={isWebLayout ? 56 : 52}
        />
      ) : null}
      {business.phone !== null && whatsappUrl(business.phone) !== null ? (
        <ContactRow
          testID="business-detail-whatsapp"
          icon="message-circle"
          label={dictionary.whatsapp}
          value={business.phone}
          showIcon={!isWebLayout}
          minH={isWebLayout ? 56 : 52}
        />
      ) : null}
      {business.address !== null ? (
        <ContactRow
          testID="business-detail-address"
          icon="map-pin"
          label={dictionary.address}
          value={business.address}
          showIcon={!isWebLayout}
          minH={isWebLayout ? 56 : 52}
        />
      ) : null}
      {hours.length > 0 ? (
        <YStack
          testID="business-detail-hours"
          minH={isWebLayout ? 56 : 52}
          py={10}
          gap={12}
          flexDirection="row"
          items="center"
        >
          {isWebLayout ? null : (
            <YStack
              width={36}
              height={36}
              shrink={0}
              bg="surface2"
              rounded={999}
              items="center"
              justify="center"
            >
              <Icon name="clock" size={20} tone="accent" />
            </YStack>
          )}
          <YStack flex={1} minW={0} gap={2}>
            <XStack width="100%" minW={0}>
              <FittedText
                text={dictionary.schedule}
                maxFontSize={12}
                minFontSize={9}
                color="muted"
              />
            </XStack>
            {hourLines(hours, dictionary.weekdays).map((line) => (
              <XStack key={line} width="100%" minW={0}>
                <FittedText
                  text={line}
                  maxFontSize={14}
                  minFontSize={9}
                  color="text"
                  fontWeight="700"
                />
              </XStack>
            ))}
          </YStack>
        </YStack>
      ) : null}
    </>
  );

  const whatsappPrimary = isWeb;
  const contactActions = (
    <XStack shrink={0} gap={8} pt={4}>
      {isWeb ? null : (
        <Button
          testID="business-detail-action-call"
          type="button"
          flex={1}
          minH={56}
          p={0}
          rounded={18}
          bg="accent"
          disabled={call === null}
          opacity={call === null ? 0.4 : 1}
          onPress={() => {
            if (call !== null) openExternal(call);
          }}
        >
          <YStack items="center" justify="center" gap={4}>
            <Icon name="phone" size={20} tone="onAccent" />
            <XStack width="100%" minW={0} justify="center">
              <FittedText
                text={dictionary.call}
                maxFontSize={13}
                minFontSize={9}
                color="onAccent"
                fontWeight="700"
                textAlign="center"
              />
            </XStack>
          </YStack>
        </Button>
      )}
      <Button
        testID="business-detail-action-whatsapp"
        type="button"
        flex={1}
        minH={56}
        p={0}
        rounded={18}
        bg={whatsappPrimary ? "accent" : "surface2"}
        disabled={wa === null}
        opacity={wa === null ? 0.4 : 1}
        onPress={() => {
          if (wa !== null) openExternal(wa);
        }}
      >
        <YStack items="center" justify="center" gap={4}>
          <Icon name="message-circle" size={20} tone={whatsappPrimary ? "onAccent" : "text"} />
          <XStack width="100%" minW={0} justify="center">
            <FittedText
              text={dictionary.whatsapp}
              maxFontSize={13}
              minFontSize={9}
              color={whatsappPrimary ? "onAccent" : "text"}
              fontWeight="700"
              textAlign="center"
            />
          </XStack>
        </YStack>
      </Button>
      <Button
        testID="business-detail-action-directions"
        type="button"
        flex={1}
        minH={56}
        p={0}
        rounded={18}
        bg="surface2"
        disabled={maps === null}
        opacity={maps === null ? 0.4 : 1}
        onPress={() => {
          if (maps !== null) openExternal(maps);
        }}
      >
        <YStack items="center" justify="center" gap={4}>
          <Icon name="navigation" size={20} tone="text" />
          <XStack width="100%" minW={0} justify="center">
            <FittedText
              text={dictionary.directions}
              maxFontSize={13}
              minFontSize={9}
              color="text"
              fontWeight="700"
              textAlign="center"
            />
          </XStack>
        </YStack>
      </Button>
    </XStack>
  );

  const nameRow = (
    <XStack shrink={0} gap={8} items="center">
      {isWebLayout && onBack !== undefined ? (
        <BackButton testID="business-detail-back" label={dictionary.back} onPress={onBack} />
      ) : null}
      <FittedText
        text={business.name}
        maxFontSize={22}
        minFontSize={12}
        color="text"
        fontWeight="700"
      />
    </XStack>
  );

  const badges = (
    <XStack gap={6} flexWrap="wrap">
      <Badge label={dictionary.open} tone="ok" />
      {business.delivery ? <Badge label={dictionary.delivery} tone="ok" /> : null}
    </XStack>
  );

  const heroBlock = (
    <YStack
      testID="business-detail-hero"
      position="relative"
      height={heroHeight}
      rounded={18}
      overflow="hidden"
    >
      {hero?.url ? (
        <OptimizedImage src={hero.url} alt={business.name} fill objectFit="cover" rounded={18} />
      ) : (
        <Placeholder height={heroHeight} rounded={18} />
      )}
      {onReport !== undefined ? (
        <Button
          testID="business-detail-report"
          type="button"
          aria-label={dictionary.reportContent}
          position="absolute"
          t={4}
          r={4}
          width={44}
          height={44}
          px={0}
          bg="bg"
          borderWidth={1}
          borderColor="borderColor"
          rounded={999}
          opacity={0.9}
          onPress={onReport}
        >
          <Icon name="flag" size={20} tone="text" />
        </Button>
      ) : null}
    </YStack>
  );

  if (!isWebLayout) {
    return (
      <YStack testID="business-detail" flex={1} minH={0} bg="bg" px={12}>
        <YStack
          flex={1}
          minH={0}
          gap={10}
          pt={10}
          px={16}
          pb={16}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
          overflow="hidden"
        >
          <YStack width={40} height={5} shrink={0} self="center" bg="borderColor" rounded={9} />
          {heroBlock}
          {nameRow}
          {badges}
          <YStack
            ref={contactHoverRef}
            position="relative"
            flex={1}
            minH={0}
            style={{ paddingRight: 8 }}
          >
            <ScrollView
              ref={contactScrollRef}
              testID="business-detail-info-scroll"
              flex={1}
              minH={0}
              showsVerticalScrollIndicator={false}
              {...(isWeb ? {} : contactNativeScrollbar.handlers)}
            >
              {contact}
            </ScrollView>
            <ScrollbarThumb
              testID="business-detail-contact-scroll-thumb"
              orientation="vertical"
              geometry={contactScrollbar.geometry}
              visible={contactScrollbar.visible}
              dragging={contactScrollbar.dragging}
              thumbRef={contactScrollbar.thumbRef}
            />
          </YStack>
          {products.length > 0 && onOpenProducts !== undefined ? (
            <Button
              testID="business-detail-products"
              type="button"
              minH={64}
              p={10}
              gap={12}
              items="center"
              justify="flex-start"
              bg="surface2"
              borderWidth={0}
              rounded={18}
              onPress={onOpenProducts}
            >
              <XStack gap={6} shrink={0}>
                {products.slice(0, 3).map((product) => {
                  const photo = productPhoto(photos, product.id);

                  return (
                    <YStack
                      key={product.id}
                      width={44}
                      height={44}
                      rounded={12}
                      overflow="hidden"
                      bg="surface"
                    >
                      {photo?.url ? (
                        <OptimizedImage
                          src={photo.url}
                          alt={product.name}
                          fill
                          objectFit="cover"
                          rounded={12}
                        />
                      ) : (
                        <Placeholder height={44} rounded={12} />
                      )}
                    </YStack>
                  );
                })}
              </XStack>
              <YStack flex={1} minW={0} gap={2} items="flex-start">
                <XStack width="100%" minW={0}>
                  <FittedText
                    text={dictionary.viewProducts}
                    maxFontSize={15}
                    minFontSize={10}
                    color="text"
                    fontWeight="700"
                  />
                </XStack>
                <XStack width="100%" minW={0}>
                  <FittedText
                    text={`${dictionary.productsCount(products.length)} · ${dictionary.productsFrom(
                      formatMoney(Math.min(...products.map((product) => product.price))),
                    )}`}
                    maxFontSize={13}
                    minFontSize={9}
                    color="muted"
                  />
                </XStack>
              </YStack>
              <Icon name="chevron-right" size={20} tone="muted" />
            </Button>
          ) : null}
          {contactActions}
        </YStack>
      </YStack>
    );
  }

  return (
    <YStack
      testID="business-detail"
      flex={1}
      minH={0}
      bg="bg"
      gap={layoutGap}
      px={layoutPaddingX}
      pt={layoutPaddingTop}
      pb={0}
    >
      <XStack flex={1} minH={0} gap={layoutGap} justify={hasProducts ? "flex-start" : "center"}>
        <YStack
          width={cardWidth}
          maxW={cardMaxW}
          shrink={0}
          self="stretch"
          gap={contentGap}
          p={cardPadding}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
          overflow="hidden"
        >
          {heroBlock}
          {nameRow}
          {badges}
          <YStack
            ref={contactHoverRef}
            position="relative"
            flex={1}
            minH={0}
            style={{ paddingRight: 8 }}
          >
            <ScrollView
              ref={contactScrollRef}
              flex={1}
              minH={0}
              showsVerticalScrollIndicator={false}
              {...(isWeb ? {} : contactNativeScrollbar.handlers)}
            >
              {contact}
            </ScrollView>
            <ScrollbarThumb
              testID="business-detail-contact-scroll-thumb"
              orientation="vertical"
              geometry={contactScrollbar.geometry}
              visible={contactScrollbar.visible}
              dragging={contactScrollbar.dragging}
              thumbRef={contactScrollbar.thumbRef}
            />
          </YStack>
          {contactActions}
        </YStack>
        {hasProducts ? (
          <YStack
            flex={1}
            minW={0}
            p={cardPadding}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <XStack width="100%" minW={0} mb={4}>
              <FittedText
                text={dictionary.productsCount(products.length)}
                maxFontSize={16}
                minFontSize={10}
                color="text"
                fontWeight="700"
              />
            </XStack>
            <YStack
              ref={productsHoverRef}
              position="relative"
              flex={1}
              minH={0}
              style={{ paddingRight: 8 }}
            >
              <ScrollView
                ref={productsScrollRef}
                testID="business-detail-products-scroll"
                flex={1}
                minH={0}
                showsVerticalScrollIndicator={false}
                {...(isWeb ? {} : productsNativeScrollbar.handlers)}
              >
                <YStack>
                  {products.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      photo={productPhoto(photos, product.id)}
                      showDescription={false}
                      onPress={() => onOpenProduct(product.id)}
                    />
                  ))}
                </YStack>
              </ScrollView>
              <ScrollbarThumb
                testID="business-detail-products-scroll-thumb"
                orientation="vertical"
                geometry={productsScrollbar.geometry}
                visible={productsScrollbar.visible}
                dragging={productsScrollbar.dragging}
                thumbRef={productsScrollbar.thumbRef}
              />
            </YStack>
          </YStack>
        ) : null}
      </XStack>
    </YStack>
  );
}
