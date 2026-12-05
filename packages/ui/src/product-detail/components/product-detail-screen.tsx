import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import {
  type ProductDetailVariant,
  ProductDetailView,
} from "@aqui-suena/ui/product-detail/components/product-detail-view";
import {
  type ProductDetailLoader,
  useProductDetail,
} from "@aqui-suena/ui/product-detail/hooks/use-product-detail";
import { Button, Text, YStack } from "tamagui";

export type ProductDetailScreenProps = {
  productId: string;
  variant: ProductDetailVariant;
  onBack?: () => void;
  load?: ProductDetailLoader;
};

export function ProductDetailScreen({
  productId,
  variant,
  onBack,
  load,
}: ProductDetailScreenProps) {
  const { dictionary } = useLocale();
  const query = useProductDetail(productId, load);
  const player = variant === "mobile" ? <PersistentPlayer /> : null;

  if (query.isPending) {
    return (
      <YStack flex={1} minH={0} bg="bg">
        <PlayerDockLayout player={player}>
          <YStack flex={1} minH={0} items="center" justify="center" p={24}>
            <Text testID="product-detail-loading" color="muted" fontSize={14}>
              {dictionary.detailLoading}
            </Text>
          </YStack>
        </PlayerDockLayout>
      </YStack>
    );
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg">
        <PlayerDockLayout player={player}>
          <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
            <Text testID="product-detail-error" role="alert" color="error" fontSize={14}>
              {dictionary.detailError}
            </Text>
            <Button
              testID="product-detail-retry"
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

  return (
    <YStack
      flex={1}
      minH={0}
      bg="bg"
      pt={variant === "mobile" ? 8 : 0}
      pb={variant === "mobile" ? 16 : 0}
    >
      <YStack flex={1} minH={0}>
        <ProductDetailView
          variant={variant}
          product={query.data.product}
          business={query.data.business}
          photos={query.data.photos}
          onBack={onBack}
        />
      </YStack>
      {player}
    </YStack>
  );
}
