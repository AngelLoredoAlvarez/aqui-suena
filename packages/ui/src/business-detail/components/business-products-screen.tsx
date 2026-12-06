import { ProductRow } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import {
  type BusinessDetailLoader,
  useBusinessDetail,
} from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { callUrl, productPhoto, whatsappUrl } from "@aqui-suena/ui/business-detail/utils/format";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { Icon } from "@aqui-suena/ui/shared";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, isWeb, ScrollView, Text, XStack, YStack } from "tamagui";

export type BusinessProductsScreenProps = {
  businessId: string;
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  load?: BusinessDetailLoader;
};

export function BusinessProductsScreen({
  businessId,
  onBack,
  onOpenProduct,
  load,
}: BusinessProductsScreenProps) {
  const { dictionary } = useLocale();
  const query = useBusinessDetail(businessId, load);

  if (query.isPending) {
    return (
      <YStack flex={1} minH={0} bg="bg" items="center" justify="center" p={24}>
        <Text testID="business-products-loading" color="muted" fontSize={14}>
          {dictionary.detailLoading}
        </Text>
      </YStack>
    );
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg" items="center" justify="center" gap={12} p={24}>
        <Text testID="business-products-error" role="alert" color="error" fontSize={14}>
          {dictionary.detailError}
        </Text>
        <Button
          testID="business-products-retry"
          type="button"
          bg="surface2"
          borderWidth={1}
          borderColor="borderColor"
          rounded={999}
          minH={40}
          px={16}
          onPress={() => void query.refetch()}
        >
          <Text color="text" fontWeight="700" fontSize={13}>
            {dictionary.retry}
          </Text>
        </Button>
      </YStack>
    );
  }

  const business = query.data.business;
  const products = query.data.products.items;
  const photos = query.data.photos.items;
  const call = callUrl(business.phone);
  const wa = whatsappUrl(business.phone);

  return (
    <YStack testID="business-products" flex={1} minH={0} bg="bg" pb={16}>
      <PlayerDockLayout player={<PersistentPlayer />}>
        <YStack flex={1} minH={0} px={12} gap={12}>
          <XStack height={56} gap={10} items="center">
            {onBack !== undefined ? (
              <BackButton
                testID="business-products-back"
                label={dictionary.backToProducts}
                onPress={onBack}
              />
            ) : null}
            <YStack flex={1} minW={0} gap={1}>
              <Text color="text" fontWeight="700" fontSize={18} numberOfLines={1}>
                {business.name}
              </Text>
              <Text color="muted" fontSize={13}>
                {dictionary.productsTitle}
              </Text>
            </YStack>
            {isWeb || call === null ? null : (
              <Button
                testID="business-products-call"
                type="button"
                aria-label={dictionary.call}
                width={44}
                height={44}
                px={0}
                bg="surface2"
                rounded={999}
                onPress={() => openExternal(call)}
              >
                <Icon name="phone" size={20} tone="text" />
              </Button>
            )}
            {wa !== null ? (
              <Button
                testID="business-products-whatsapp"
                type="button"
                aria-label={dictionary.whatsapp}
                width={44}
                height={44}
                px={0}
                bg="accent"
                rounded={999}
                onPress={() => openExternal(wa)}
              >
                <Icon name="message-circle" size={20} tone="onAccent" />
              </Button>
            ) : null}
          </XStack>
          <YStack
            flex={1}
            minH={0}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <XStack px={16} py={10} justify="space-between" items="center">
              <Text color="text" fontWeight="700" fontSize={16}>
                {dictionary.productsCount(products.length)}
              </Text>
              <Text color="muted" fontSize={12}>
                {dictionary.pricesInMxn}
              </Text>
            </XStack>
            <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
              <YStack px={12} pb={16}>
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    photo={productPhoto(photos, product.id)}
                    showDescription
                    onPress={() => onOpenProduct(product.id)}
                  />
                ))}
              </YStack>
            </ScrollView>
          </YStack>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
