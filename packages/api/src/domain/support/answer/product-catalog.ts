import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";

export const PRODUCT_CATALOG_SEARCH_LIMIT = 20;
export const PRODUCT_CATALOG_PRICE_SEARCH_LIMIT = 100;
export const PRODUCT_CATALOG_SCAN_LIMIT = 1000;
export const PRODUCT_CATALOG_LOOKUP_LIMIT = 100;
export const PRODUCT_CATALOG_CATEGORY_OFFERINGS_LIMIT = 20;

export type VisibleProduct = {
  readonly accountId: string;
  readonly planId?: PlanId;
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
  listVisibleByIds?(ids: readonly string[]): Promise<VisibleProduct[]>;
  listVisibleCategoryOfferings?(
    category: BusinessCategory,
    limit?: number,
  ): Promise<readonly string[]>;
}
