import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";

export const PRODUCT_CATALOG_SEARCH_LIMIT = 20;
export const PRODUCT_CATALOG_SCAN_LIMIT = 1000;

export type VisibleProduct = {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: BusinessCategory;
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly productId: string;
  readonly productName: string;
  readonly productDescription: string | null;
  readonly productPrice: number;
};

export interface ProductCatalogSearch {
  searchVisible(query: ProductQuery, limit?: number): Promise<VisibleProduct[]>;
}
