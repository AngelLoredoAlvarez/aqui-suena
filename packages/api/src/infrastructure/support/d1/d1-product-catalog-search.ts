import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type {
  ProductCatalogSearch,
  VisibleProduct,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  PRODUCT_CATALOG_SCAN_LIMIT,
  PRODUCT_CATALOG_SEARCH_LIMIT,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  matchesProductQuery,
  type ProductQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query";

const SEARCH_SQL = `SELECT p.id, p.business_id, b.account_id, p.name, p.description, p.price,
  b.name AS business_name, b.category, b.address, b.phone
  FROM products p
  JOIN businesses b ON b.id = p.business_id
  WHERE b.hidden_at IS NULL
  ORDER BY b.name COLLATE NOCASE, p.name COLLATE NOCASE, p.id
  LIMIT ?`;

type ProductRow = {
  id: string;
  business_id: string;
  account_id: string;
  name: string;
  description: string | null;
  price: number;
  business_name: string;
  category: string;
  address: string | null;
  phone: string | null;
};

export class D1ProductCatalogSearch implements ProductCatalogSearch {
  constructor(private readonly db: D1Database) {}

  async searchVisible(
    query: ProductQuery,
    limit: number = PRODUCT_CATALOG_SEARCH_LIMIT,
  ): Promise<VisibleProduct[]> {
    if (query.terms.length === 0 && query.categories.length === 0) {
      return [];
    }

    const requested = Number.isFinite(limit) ? Math.trunc(limit) : PRODUCT_CATALOG_SEARCH_LIMIT;
    const bounded = Math.max(1, Math.min(requested, PRODUCT_CATALOG_SEARCH_LIMIT));
    const result = await this.db.prepare(SEARCH_SQL).bind(PRODUCT_CATALOG_SCAN_LIMIT).all();
    const products: VisibleProduct[] = [];

    for (const raw of result.results) {
      const product = this.mapRow(raw as ProductRow);

      if (
        !matchesProductQuery(`${product.productName} ${product.productDescription ?? ""}`, query)
      ) {
        continue;
      }

      products.push(product);

      if (products.length >= bounded) break;
    }

    return products;
  }

  private mapRow(row: ProductRow): VisibleProduct {
    return {
      accountId: row.account_id,
      businessId: row.business_id,
      businessName: row.business_name,
      businessCategory: row.category as BusinessCategory,
      businessAddress: row.address,
      businessPhone: row.phone,
      productId: row.id,
      productName: row.name,
      productDescription: row.description,
      productPrice: row.price,
    };
  }
}
