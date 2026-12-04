import type {
  BusinessDetailView as Business,
  PhotoView,
  ProductView,
} from "@aqui-suena/api/client";
import {
  formatMoney,
  productPhoto,
  whatsappActionLabel,
  whatsappUrl,
} from "@aqui-suena/ui/business-detail/utils/format";
import { useLocale } from "@aqui-suena/ui/i18n";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, ScrollView, Text, XStack, YStack } from "tamagui";

export type ProductDetailVariant = "web" | "mobile";

export type ProductDetailViewProps = {
  variant: ProductDetailVariant;
  product: ProductView;
  business: Business;
  photos: readonly PhotoView[];
  onBack?: () => void;
};

export function ProductDetailView({
  variant,
  product,
  business,
  photos,
  onBack,
}: ProductDetailViewProps) {
  const { dictionary } = useLocale();
  const photo = productPhoto(photos, product.id);
  const isWeb = variant === "web";
  const wa = whatsappUrl(business.phone);
  const cta = whatsappActionLabel(business.category, {
    order: dictionary.orderWhatsApp,
    ask: dictionary.askWhatsApp,
    book: dictionary.bookWhatsApp,
  });

  const header = (
    <XStack shrink={0} gap={8} items="center">
      {onBack !== undefined ? (
        <BackButton
          testID="product-detail-back"
          label={dictionary.backToProducts}
          onPress={onBack}
        />
      ) : null}
      <YStack flex={1} minW={0} gap={1}>
        <Text color="text" fontWeight="700" fontSize={18} numberOfLines={1}>
          {business.name}
        </Text>
        <Text color="muted" fontSize={13}>
          {dictionary.productLabel}
        </Text>
      </YStack>
    </XStack>
  );

  const photoContent = (rounded: number) =>
    photo?.url ? (
      <OptimizedImage src={photo.url} alt={product.name} fill objectFit="cover" rounded={rounded} />
    ) : (
      <YStack flex={1} bg="surface2" items="center" justify="center">
        <Icon name="image" size={40} tone="muted" />
      </YStack>
    );

  const info = (
    <YStack flex={1} minW={0} gap={10}>
      <XStack justify="space-between" items="flex-start" gap={10}>
        <Text color="text" fontWeight="700" fontSize={isWeb ? 26 : 22} flex={1} numberOfLines={3}>
          {product.name}
        </Text>
        <Text color="accent" fontWeight="700" fontSize={isWeb ? 26 : 22}>
          {formatMoney(product.price)}
        </Text>
      </XStack>
      {product.description !== null ? (
        <Text color="muted" fontSize={14} lineHeight={1.45}>
          {product.description}
        </Text>
      ) : null}
      <Text color="muted" fontSize={12}>
        {dictionary.productDisclaimer}
      </Text>
      {wa !== null ? (
        <Button
          testID="product-detail-whatsapp"
          type="button"
          mt="auto"
          minH={48}
          gap={8}
          items="center"
          justify="center"
          bg="accent"
          rounded={999}
          onPress={() => openExternal(wa)}
        >
          <Icon name="message-circle" size={20} tone="onAccent" />
          <Text color="onAccent" fontWeight="700" fontSize={14}>
            {cta}
          </Text>
        </Button>
      ) : null}
    </YStack>
  );

  if (!isWeb) {
    return (
      <YStack testID="product-detail" flex={1} minH={0} bg="bg" px={12} gap={12}>
        <XStack height={56} gap={8} items="center">
          {header}
        </XStack>
        <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
          <YStack
            mb={16}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <YStack testID="product-detail-photo" height={200}>
              {photoContent(0)}
            </YStack>
            <YStack gap={10} p={16}>
              {info}
            </YStack>
          </YStack>
        </ScrollView>
      </YStack>
    );
  }

  return (
    <YStack testID="product-detail" flex={1} minH={0} bg="bg" gap={10} px={24} py={12}>
      <XStack shrink={0} gap={10} items="center">
        {header}
      </XStack>
      <XStack flex={1} minH={0} gap={20}>
        <YStack
          testID="product-detail-photo"
          width={560}
          shrink={0}
          self="stretch"
          rounded={28}
          overflow="hidden"
        >
          {photoContent(28)}
        </YStack>
        <YStack
          flex={1}
          minW={0}
          p={20}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
        >
          {info}
        </YStack>
      </XStack>
    </YStack>
  );
}
