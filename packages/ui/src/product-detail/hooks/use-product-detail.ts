import { fetchProductDetail, type ProductDetailData } from "@aqui-suena/api/client/catalog";
import { useQuery } from "@tanstack/react-query";

export type ProductDetailLoader = (productId: string) => Promise<ProductDetailData>;

export function useProductDetail(
  productId: string,
  load: ProductDetailLoader = (id) => fetchProductDetail(id),
) {
  return useQuery({
    queryKey: ["product-detail", productId],
    queryFn: () => load(productId),
    enabled: productId.length > 0,
    retry: false,
  });
}
