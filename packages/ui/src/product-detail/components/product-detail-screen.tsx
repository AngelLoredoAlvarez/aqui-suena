import {
  CatalogDetailError,
  CatalogDetailLoading,
  CatalogDetailSkeleton,
  catalogDetailContentTopPadding,
} from "@aqui-suena/ui/catalog-detail/components/catalog-detail-screen";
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
import { useMedia, YStack } from "tamagui";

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
  return catalogDetailContentTopPadding({ variant, isXl });
}

export function ProductDetailSkeleton({ variant }: { variant: ProductDetailVariant }) {
  return <CatalogDetailSkeleton variant={variant} testIDPrefix="product-detail" />;
}

export function ProductDetailLoading({ variant }: { variant: ProductDetailVariant }) {
  return <CatalogDetailLoading variant={variant} testIDPrefix="product-detail" />;
}

export function ProductDetailScreen({
  productId,
  variant,
  onBack,
  load,
}: ProductDetailScreenProps) {
  const isXl = useMedia().xl;
  const query = useProductDetail(productId, load);
  const contentTopPadding = productDetailContentTopPadding({ variant, isXl });

  if (query.isPending) {
    return <ProductDetailLoading variant={variant} />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <CatalogDetailError
        variant={variant}
        testIDPrefix="product-detail"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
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
