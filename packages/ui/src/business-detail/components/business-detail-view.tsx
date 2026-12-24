import type {
  BusinessDetailView as Business,
  HourView,
  PhotoView,
  ProductView,
  ServiceView,
  WorkEntryView,
} from "@aqui-suena/api/client";
import {
  businessPhoto,
  formatMoney,
  hourLines,
  productPhoto,
  servicePhoto,
} from "@aqui-suena/ui/business-detail/utils/format";
import { useLocale } from "@aqui-suena/ui/i18n";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { callUrl, mapsUrl, whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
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
  services?: readonly ServiceView[];
  photos: readonly PhotoView[];
  workEntries: readonly WorkEntryView[];
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenService: (serviceId: string) => void;
  onOpenProducts?: () => void;
  onOpenServices?: () => void;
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

function Badge({ label, tone, testID }: { label: string; tone: "ok" | "error"; testID?: string }) {
  return (
    <Text
      testID={testID}
      color={tone}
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

export function ServiceRow({
  service,
  photo,
  onPress,
}: {
  service: ServiceView;
  photo: PhotoView | null;
  onPress: () => void;
}) {
  const { dictionary } = useLocale();
  const media = useMedia();

  return (
    <Button
      testID={`business-detail-service-${service.id}`}
      type="button"
      minH={media.xl ? 76 : 68}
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
      <YStack width={56} height={56} shrink={0} rounded={14} overflow="hidden">
        {photo?.url ? (
          <OptimizedImage src={photo.url} alt={service.name} fill objectFit="cover" rounded={14} />
        ) : (
          <Placeholder height={56} rounded={14} />
        )}
      </YStack>
      <YStack flex={1} minW={0} gap={2} items="flex-start">
        <XStack width="100%" minW={0} gap={8} items="center">
          <YStack flex={1} minW={0}>
            <FittedText
              text={service.name}
              maxFontSize={media.xl ? 15 : 14}
              minFontSize={10}
              color="text"
              fontWeight="700"
            />
          </YStack>
          <Text color="text" fontWeight="700" fontSize={media.xl ? 15 : 14} shrink={0}>
            {service.basePrice !== null ? formatMoney(service.basePrice) : dictionary.serviceQuote}
          </Text>
          <Icon name="chevron-right" size={18} tone="muted" />
        </XStack>
        {service.description !== null && service.description.length > 0 ? (
          <Text color="muted" fontSize={13} lineHeight={1.35} style={{ textAlign: "left" }}>
            {service.description}
          </Text>
        ) : null}
      </YStack>
    </Button>
  );
}

function useDetailScrollbar() {
  const scrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const hoverRef = useRef<TamaguiElement>(null);
  const web = useHoverScrollbar({
    scrollRef,
    hoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const native = useNativeScrollbar({ enabled: !isWeb });
  const state = isWeb ? web : native;

  return {
    scrollRef,
    hoverRef,
    geometry: state.geometry,
    visible: state.visible,
    dragging: state.dragging,
    thumbRef: state.thumbRef,
    handlers: isWeb ? {} : native.handlers,
  };
}

export function BusinessDetailView({
  variant,
  business,
  hours,
  products,
  services = [],
  photos,
  workEntries,
  onBack,
  onOpenProduct,
  onOpenService,
  onOpenProducts,
  onOpenServices,
  onReport,
}: BusinessDetailViewProps) {
  const { dictionary } = useLocale();
  const media = useMedia();
  const height = useViewportHeight();
  const hero = businessPhoto(photos);
  const isWideVariant = variant === "web";
  const isXl = media.xl;
  const compact = isWideVariant && isXl && height > 0 && height < 840;
  const hasProducts = products.length > 0;
  const hasServices = services.length > 0;
  const hasCatalog = hasProducts || hasServices;
  const call = callUrl(business.phone);
  const wa = whatsappUrl(business.phone);
  const maps = mapsUrl(business.address);

  const spacious = isXl && !compact;

  const heroHeight = spacious ? 220 : 100;
  const cardPadding = spacious ? 20 : 16;
  const contentGap = spacious ? 10 : 8;
  const layoutGap = spacious ? 20 : 12;
  const layoutPaddingX = spacious ? 24 : 12;

  const contactScroll = useDetailScrollbar();
  const productsScroll = useDetailScrollbar();

  let cardWidth: number | "100%" = "100%";
  let cardMaxW: number | undefined;

  if (hasCatalog) {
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
          showIcon={!isWideVariant}
          minH={isWideVariant ? 56 : 52}
        />
      ) : null}
      {business.phone !== null && whatsappUrl(business.phone) !== null ? (
        <ContactRow
          testID="business-detail-whatsapp"
          icon="message-circle"
          label={dictionary.whatsapp}
          value={business.phone}
          showIcon={!isWideVariant}
          minH={isWideVariant ? 56 : 52}
        />
      ) : null}
      {business.address !== null ? (
        <ContactRow
          testID="business-detail-address"
          icon="map-pin"
          label={dictionary.address}
          value={business.address}
          showIcon={!isWideVariant}
          minH={isWideVariant ? 56 : 52}
        />
      ) : null}
      {hours.length > 0 ? (
        <YStack
          testID="business-detail-hours"
          minH={isWideVariant ? 56 : 52}
          py={10}
          gap={12}
          flexDirection="row"
          items="center"
        >
          {isWideVariant ? null : (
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
      {isWideVariant && onBack !== undefined ? (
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
      <Badge
        testID="business-detail-status"
        label={business.isOpen ? dictionary.open : dictionary.closed}
        tone={business.isOpen ? "ok" : "error"}
      />
      {business.delivery ? (
        <Badge testID="business-detail-delivery" label={dictionary.delivery} tone="ok" />
      ) : null}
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

  if (!isWideVariant) {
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
            ref={contactScroll.hoverRef}
            position="relative"
            flex={1}
            minH={0}
            style={{ paddingRight: 8 }}
          >
            <ScrollView
              ref={contactScroll.scrollRef}
              testID="business-detail-info-scroll"
              flex={1}
              minH={0}
              showsVerticalScrollIndicator={false}
              {...contactScroll.handlers}
            >
              {contact}
            </ScrollView>
            <ScrollbarThumb
              testID="business-detail-contact-scroll-thumb"
              orientation="vertical"
              geometry={contactScroll.geometry}
              visible={contactScroll.visible}
              dragging={contactScroll.dragging}
              thumbRef={contactScroll.thumbRef}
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
          {services.length > 0 && onOpenServices !== undefined ? (
            <Button
              testID="business-detail-services"
              type="button"
              minH={64}
              p={10}
              gap={12}
              items="center"
              justify="flex-start"
              bg="surface2"
              borderWidth={0}
              rounded={18}
              onPress={onOpenServices}
            >
              <YStack
                width={44}
                height={44}
                shrink={0}
                rounded={12}
                bg="surface"
                items="center"
                justify="center"
              >
                <Icon name="store" size={20} tone="accent" />
              </YStack>
              <YStack flex={1} minW={0} gap={2} items="flex-start">
                <XStack width="100%" minW={0}>
                  <FittedText
                    text={dictionary.viewServices}
                    maxFontSize={15}
                    minFontSize={10}
                    color="text"
                    fontWeight="700"
                  />
                </XStack>
                <XStack width="100%" minW={0}>
                  <FittedText
                    text={dictionary.servicesCount(services.length)}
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
      pb={0}
    >
      <XStack flex={1} minH={0} gap={layoutGap} justify={hasCatalog ? "flex-start" : "center"}>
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
            ref={contactScroll.hoverRef}
            position="relative"
            flex={1}
            minH={0}
            style={{ paddingRight: 8 }}
          >
            <ScrollView
              ref={contactScroll.scrollRef}
              flex={1}
              minH={0}
              showsVerticalScrollIndicator={false}
              {...contactScroll.handlers}
            >
              {contact}
            </ScrollView>
            <ScrollbarThumb
              testID="business-detail-contact-scroll-thumb"
              orientation="vertical"
              geometry={contactScroll.geometry}
              visible={contactScroll.visible}
              dragging={contactScroll.dragging}
              thumbRef={contactScroll.thumbRef}
            />
          </YStack>
          {contactActions}
        </YStack>
        {hasCatalog ? (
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
            <YStack
              ref={productsScroll.hoverRef}
              position="relative"
              flex={1}
              minH={0}
              style={{ paddingRight: 8 }}
            >
              <ScrollView
                ref={productsScroll.scrollRef}
                testID="business-detail-products-scroll"
                flex={1}
                minH={0}
                showsVerticalScrollIndicator={false}
                {...productsScroll.handlers}
              >
                <YStack>
                  {hasProducts ? (
                    <>
                      <XStack width="100%" minW={0} mb={4}>
                        <FittedText
                          text={dictionary.productsCount(products.length)}
                          maxFontSize={16}
                          minFontSize={10}
                          color="text"
                          fontWeight="700"
                        />
                      </XStack>
                      {products.map((product) => (
                        <ProductRow
                          key={product.id}
                          product={product}
                          photo={productPhoto(photos, product.id)}
                          showDescription={false}
                          onPress={() => onOpenProduct(product.id)}
                        />
                      ))}
                    </>
                  ) : null}
                  {hasServices ? (
                    <YStack gap={4} pt={hasProducts ? 8 : 0}>
                      <XStack width="100%" minW={0} mb={4}>
                        <FittedText
                          text={dictionary.servicesCount(services.length)}
                          maxFontSize={16}
                          minFontSize={10}
                          color="text"
                          fontWeight="700"
                        />
                      </XStack>
                      {services.map((service) => (
                        <ServiceRow
                          key={service.id}
                          service={service}
                          photo={servicePhoto(photos, workEntries, service)}
                          onPress={() => onOpenService(service.id)}
                        />
                      ))}
                    </YStack>
                  ) : null}
                </YStack>
              </ScrollView>
              <ScrollbarThumb
                testID="business-detail-products-scroll-thumb"
                orientation="vertical"
                geometry={productsScroll.geometry}
                visible={productsScroll.visible}
                dragging={productsScroll.dragging}
                thumbRef={productsScroll.thumbRef}
              />
            </YStack>
          </YStack>
        ) : null}
      </XStack>
    </YStack>
  );
}
