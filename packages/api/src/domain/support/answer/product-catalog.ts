import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";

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
  searchVisible(terms: readonly string[], limit?: number): Promise<VisibleProduct[]>;
}
