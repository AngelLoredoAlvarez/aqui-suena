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
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { Button, Text, useMedia, XStack, YStack } from "tamagui";

export type ProductDetailScreenProps = {
  productId: string;
  variant: ProductDetailVariant;
  onBack?: () => void;
  load?: ProductDetailLoader;
};

export function productDetailContentTopPadding({
  variant,
  isXl,
}: {
  variant: ProductDetailVariant;
  isXl: boolean;
}): number {
  return variant === "web" && isXl ? 12 : 8;
}

export function ProductDetailSkeleton({ variant }: { variant: ProductDetailVariant }) {
  const isWide = useMedia().xl;

  if (variant === "web") {
    return (
      <YStack
        testID="product-detail-loading"
        flex={1}
        minH={0}
        bg="bg"
        gap={10}
        px={isWide ? 24 : 12}
      >
        <XStack shrink={0} height={isWide ? undefined : 48} gap={10} items="center">
          <Skeleton width={32} height={24} rounded={8} />
          <YStack flex={1} minW={0} gap={6}>
            <Skeleton width={180} height={16} />
            <Skeleton width={80} height={11} />
          </YStack>
        </XStack>
        <XStack flex={1} minH={0} gap={isWide ? 20 : 16}>
          <YStack
            width={isWide ? 560 : 400}
            shrink={0}
            self="stretch"
            rounded={28}
            overflow="hidden"
          >
            <Skeleton height="100%" rounded={28} />
          </YStack>
          <YStack
            flex={1}
            minW={0}
            p={20}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            gap={12}
            overflow="hidden"
          >
            <YStack flex={1} minH={0} gap={12} overflow="hidden">
              <XStack justify="space-between" items="center" gap={8}>
                <Skeleton width="45%" height={24} />
                <Skeleton width={80} height={24} />
              </XStack>
              <Skeleton width="80%" height={14} />
              <Skeleton width="60%" height={14} />
            </YStack>
            <Skeleton height={52} rounded={999} />
          </YStack>
        </XStack>
      </YStack>
    );
  }

  return (
    <YStack testID="product-detail-loading" flex={1} minH={0} bg="bg" px={12} gap={12}>
      <YStack
        flex={1}
        minH={0}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        overflow="hidden"
      >
        <Skeleton height={200} rounded={0} />
        <YStack flex={1} minH={0} gap={10} p={16}>
          <YStack flex={1} minH={0} gap={10} overflow="hidden">
            <XStack justify="space-between" items="center" gap={8}>
              <Skeleton width="55%" height={20} />
              <Skeleton width={70} height={20} />
            </XStack>
            <Skeleton width="80%" height={13} />
            <Skeleton width="60%" height={12} />
          </YStack>
          <Skeleton height={48} rounded={999} />
        </YStack>
      </YStack>
    </YStack>
  );
}

export function ProductDetailLoading({ variant }: { variant: ProductDetailVariant }) {
  const isXl = useMedia().xl;
  const contentTopPadding = productDetailContentTopPadding({ variant, isXl });

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
        <ProductDetailSkeleton variant={variant} />
      </PlayerDockLayout>
    </YStack>
  );
}

export function ProductDetailScreen({
  productId,
  variant,
  onBack,
  load,
}: ProductDetailScreenProps) {
  const { dictionary } = useLocale();
  const isXl = useMedia().xl;
  const query = useProductDetail(productId, load);
  const contentTopPadding = productDetailContentTopPadding({ variant, isXl });
  const player = <PersistentPlayer />;

  if (query.isPending) {
    return <ProductDetailLoading variant={variant} />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
        <PlayerDockLayout contentTopPadding={contentTopPadding} player={player}>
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
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={player}>
        <ProductDetailView
          variant={variant}
          product={query.data.product}
          business={query.data.business}
          photos={query.data.photos}
          onBack={onBack}
        />
      </PlayerDockLayout>
    </YStack>
  );
}
