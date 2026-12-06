import type {
  BusinessDetailView as Business,
  HourView,
  PhotoView,
  ProductView,
} from "@aqui-suena/api/client";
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
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, isWeb, ScrollView, Text, XStack, YStack } from "tamagui";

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
  onPress,
  testID,
}: {
  icon: "phone" | "message-circle" | "map-pin";
  label: string;
  value: string;
  onPress?: () => void;
  testID: string;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      minH={52}
      p={0}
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
      <YStack flex={1} minW={0} gap={2}>
        <XStack width="100%" minW={0}>
          <FittedText text={label} maxFontSize={12} minFontSize={9} color="muted" />
        </XStack>
        <XStack width="100%" minW={0}>
          <FittedText text={value} maxFontSize={14} minFontSize={9} color="text" fontWeight="700" />
        </XStack>
      </YStack>
      <Icon name="chevron-right" size={18} tone="muted" />
    </Button>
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
  return (
    <Button
      testID={`business-detail-product-${product.id}`}
      type="button"
      minH={showDescription ? 92 : 88}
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
        <Text color="text" fontWeight="700" fontSize={15} numberOfLines={1}>
          {product.name}
        </Text>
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
      <Text color="text" fontWeight="700" fontSize={15}>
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
  const hero = businessPhoto(photos);
  const heroHeight = variant === "web" ? 220 : 100;
  const isWebLayout = variant === "web";
  const call = callUrl(business.phone);
  const wa = whatsappUrl(business.phone);
  const maps = mapsUrl(business.address);

  const contact = (
    <>
      {business.phone !== null ? (
        <ContactRow
          testID="business-detail-phone"
          icon="phone"
          label={dictionary.phone}
          value={business.phone}
          onPress={() => {
            const url = callUrl(business.phone);
            if (url !== null) openExternal(url);
          }}
        />
      ) : null}
      {business.phone !== null && whatsappUrl(business.phone) !== null ? (
        <ContactRow
          testID="business-detail-whatsapp"
          icon="message-circle"
          label={dictionary.whatsapp}
          value={business.phone}
          onPress={() => openExternal(whatsappUrl(business.phone) ?? "")}
        />
      ) : null}
      {business.address !== null ? (
        <ContactRow
          testID="business-detail-address"
          icon="map-pin"
          label={dictionary.address}
          value={business.address}
          onPress={() => openExternal(mapsUrl(business.address) ?? "")}
        />
      ) : null}
      {hours.length > 0 ? (
        <YStack testID="business-detail-hours" gap={2} py={10}>
          <XStack width="100%" minW={0}>
            <FittedText text={dictionary.schedule} maxFontSize={12} minFontSize={9} color="muted" />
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
      ) : null}
    </>
  );

  const nameRow = (
    <XStack shrink={0} gap={8} items="center">
      {isWebLayout && onBack !== undefined ? (
        <BackButton testID="business-detail-back" label={dictionary.back} onPress={onBack} />
      ) : null}
      <Text color="text" fontWeight="700" fontSize={22} flex={1} numberOfLines={2}>
        {business.name}
      </Text>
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
      <YStack testID="business-detail" flex={1} minH={0} bg="bg" px={12} gap={12}>
        <XStack height={48} gap={8} items="center">
          {onBack !== undefined ? (
            <BackButton testID="business-detail-back" label={dictionary.back} onPress={onBack} />
          ) : null}
          <Text color="text" fontWeight="700" fontSize={20}>
            {dictionary.appTitle}
          </Text>
        </XStack>
        <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
          <YStack
            gap={10}
            p={16}
            mb={16}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
          >
            <YStack width={40} height={5} shrink={0} self="center" bg="borderColor" rounded={9} />
            {heroBlock}
            {nameRow}
            {badges}
            {contact}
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
                  <Text color="text" fontWeight="700" fontSize={15}>
                    {dictionary.viewProducts}
                  </Text>
                  <Text color="muted" fontSize={13}>
                    {dictionary.productsCount(products.length)} ·{" "}
                    {dictionary.productsFrom(
                      formatMoney(Math.min(...products.map((product) => product.price))),
                    )}
                  </Text>
                </YStack>
                <Icon name="chevron-right" size={20} tone="muted" />
              </Button>
            ) : null}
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
                    <Text color="onAccent" fontWeight="700" fontSize={13}>
                      {dictionary.call}
                    </Text>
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
                bg="surface2"
                disabled={wa === null}
                opacity={wa === null ? 0.4 : 1}
                onPress={() => {
                  if (wa !== null) openExternal(wa);
                }}
              >
                <YStack items="center" justify="center" gap={4}>
                  <Icon name="message-circle" size={20} tone="text" />
                  <Text color="text" fontWeight="700" fontSize={13}>
                    {dictionary.whatsapp}
                  </Text>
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
                  <Text color="text" fontWeight="700" fontSize={13}>
                    {dictionary.directions}
                  </Text>
                </YStack>
              </Button>
            </XStack>
          </YStack>
        </ScrollView>
      </YStack>
    );
  }

  const hasProducts = products.length > 0;

  return (
    <YStack testID="business-detail" flex={1} minH={0} bg="bg" gap={20} px={24} py={20}>
      <XStack flex={1} minH={0} gap={20} justify={hasProducts ? "flex-start" : "center"}>
        <YStack
          width={hasProducts ? 480 : 560}
          shrink={0}
          gap={10}
          p={20}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
        >
          {heroBlock}
          {nameRow}
          {badges}
          {contact}
        </YStack>
        {hasProducts ? (
          <YStack
            flex={1}
            minW={0}
            p={20}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <Text color="text" fontWeight="700" fontSize={16} mb={4}>
              {dictionary.productsCount(products.length)}
            </Text>
            <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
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
          </YStack>
        ) : null}
      </XStack>
    </YStack>
  );
}
