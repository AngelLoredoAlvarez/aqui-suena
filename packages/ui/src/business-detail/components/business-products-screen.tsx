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
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { ThemeToggleButton } from "@aqui-suena/ui/shared/theme-toggle-button";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { useRef } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  XStack,
  YStack,
} from "tamagui";

export type BusinessProductsScreenProps = {
  businessId: string;
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  load?: BusinessDetailLoader;
};

export function BusinessProductsSkeleton() {
  return (
    <YStack testID="business-products-loading" flex={1} minH={0} bg="bg" px={12} gap={12}>
      <XStack height={56} gap={10} items="center">
        <Skeleton width={32} height={24} rounded={8} />
        <YStack flex={1} gap={6}>
          <Skeleton width="55%" height={16} />
          <Skeleton width="35%" height={11} />
        </YStack>
        <Skeleton width={44} height={44} rounded={999} />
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
        <XStack px={16} py={10} justify="space-between" items="center" gap={8}>
          <Skeleton width={90} height={16} />
          <Skeleton width={80} height={12} />
        </XStack>
        <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
          <YStack px={12} pb={16}>
            {Array.from({ length: 6 }, (_, row) => (
              <XStack
                key={row}
                p={8}
                minH={92}
                gap={12}
                items="center"
                borderBottomWidth={1}
                borderColor="borderColor"
              >
                <Skeleton width={72} height={72} rounded={14} />
                <YStack flex={1} gap={6}>
                  <Skeleton width="60%" height={14} />
                  <Skeleton width="80%" height={11} />
                </YStack>
                <Skeleton width={48} height={14} />
              </XStack>
            ))}
          </YStack>
        </ScrollView>
      </YStack>
    </YStack>
  );
}

export function BusinessProductsLoading() {
  return (
    <YStack flex={1} minH={0} bg="bg" pb={16}>
      <PlayerDockLayout player={<PersistentPlayer />}>
        <BusinessProductsSkeleton />
      </PlayerDockLayout>
    </YStack>
  );
}

export function BusinessProductsScreen({
  businessId,
  onBack,
  onOpenProduct,
  load,
}: BusinessProductsScreenProps) {
  const { dictionary } = useLocale();
  const query = useBusinessDetail(businessId, load);
  const listScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const listHoverRef = useRef<TamaguiElement>(null);
  const listWebScrollbar = useHoverScrollbar({
    scrollRef: listScrollRef,
    hoverRef: listHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });
  const listNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });
  const listScrollbar = isWeb ? listWebScrollbar : listNativeScrollbar;

  if (query.isPending) {
    return <BusinessProductsLoading />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg" pb={16}>
        <PlayerDockLayout player={<PersistentPlayer />}>
          <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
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
        </PlayerDockLayout>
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
              <XStack width="100%" minW={0}>
                <FittedText
                  text={business.name}
                  maxFontSize={18}
                  minFontSize={10}
                  color="text"
                  fontWeight="700"
                />
              </XStack>
              <XStack width="100%" minW={0}>
                <FittedText
                  text={dictionary.productsTitle}
                  maxFontSize={13}
                  minFontSize={9}
                  color="muted"
                />
              </XStack>
            </YStack>
            <ThemeToggleButton />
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
            <XStack px={16} py={10} justify="space-between" items="center" gap={8}>
              <XStack flex={1} minW={0}>
                <FittedText
                  text={dictionary.productsCount(products.length)}
                  maxFontSize={16}
                  minFontSize={10}
                  color="text"
                  fontWeight="700"
                />
              </XStack>
              <FittedText
                text={dictionary.pricesInMxn}
                maxFontSize={12}
                minFontSize={8}
                color="muted"
                fill={false}
              />
            </XStack>
            <YStack
              ref={listHoverRef}
              position="relative"
              flex={1}
              minH={0}
              style={{ paddingRight: 8 }}
            >
              <ScrollView
                ref={listScrollRef}
                testID="business-products-scroll"
                flex={1}
                minH={0}
                showsVerticalScrollIndicator={false}
                {...(isWeb ? {} : listNativeScrollbar.handlers)}
              >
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
              <ScrollbarThumb
                testID="business-products-scroll-thumb"
                orientation="vertical"
                geometry={listScrollbar.geometry}
                visible={listScrollbar.visible}
                dragging={listScrollbar.dragging}
                thumbRef={listScrollbar.thumbRef}
              />
            </YStack>
          </YStack>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
