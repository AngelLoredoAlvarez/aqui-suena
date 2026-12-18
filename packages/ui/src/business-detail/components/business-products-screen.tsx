import {
  BusinessCatalogLoading,
  BusinessCatalogScreen,
  BusinessCatalogSkeleton,
} from "@aqui-suena/ui/business-detail/components/business-catalog-screen";
import { ProductRow } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import type { BusinessDetailLoader } from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { productPhoto } from "@aqui-suena/ui/business-detail/utils/format";

export type BusinessProductsScreenProps = {
  businessId: string;
  onOpenProduct: (productId: string) => void;
  load?: BusinessDetailLoader;
};

export function BusinessProductsSkeleton() {
  return <BusinessCatalogSkeleton kind="products" />;
}

export function BusinessProductsLoading() {
  return <BusinessCatalogLoading kind="products" />;
}

export function BusinessProductsScreen({
  businessId,
  onOpenProduct,
  load,
}: BusinessProductsScreenProps) {
  return (
    <BusinessCatalogScreen
      kind="products"
      businessId={businessId}
      load={load}
      selectItems={(data) => data.products.items}
      getKey={(product) => product.id}
      renderItem={(product, data) => (
        <ProductRow
          product={product}
          photo={productPhoto(data.photos.items, product.id)}
          showDescription
          onPress={() => onOpenProduct(product.id)}
        />
      )}
    />
  );
}
