import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type {
  ProductCatalogSearch,
  VisibleProduct,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  PRODUCT_CATALOG_PRICE_SEARCH_LIMIT,
  PRODUCT_CATALOG_SCAN_LIMIT,
  PRODUCT_CATALOG_SEARCH_LIMIT,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  productCategoryGroupKeywords,
  productCategoryGroupLabels,
  type SupportProductCategoryGroupSource,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  matchesProductQuery,
  type ProductQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import {
  buildSupportVocabulary,
  correctTermWithVocabulary,
  type SupportVocabulary,
  type SupportVocabularySource,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";

const SEARCH_SQL = `SELECT p.id, p.business_id, b.account_id, p.name, p.description, p.price,
  b.name AS business_name, b.category, b.address, b.phone
  FROM products p
  JOIN businesses b ON b.id = p.business_id
  WHERE b.hidden_at IS NULL
  ORDER BY b.name COLLATE NOCASE, p.name COLLATE NOCASE, p.id
  LIMIT ?`;

const LIVE_SERVICES_SQL = `SELECT s.name AS service_name, s.description AS service_description
  FROM services s
  JOIN businesses b ON b.id = s.business_id
  WHERE b.hidden_at IS NULL
  ORDER BY s.id
  LIMIT ?`;

const LIVE_BUSINESSES_SQL = `SELECT b.name AS business_name, b.category, b.subcategory,
  b.category_other, b.subcategory_other
  FROM businesses b
  WHERE b.hidden_at IS NULL
  ORDER BY b.id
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

type ServiceRow = {
  service_name?: unknown;
  service_description?: unknown;
};

type BusinessVocabularyRow = {
  business_name?: unknown;
  category?: unknown;
  subcategory?: unknown;
  category_other?: unknown;
  subcategory_other?: unknown;
};

const DEFAULT_GROUPS: SupportProductCategoryGroupSource = {
  load: async () => DEFAULT_PRODUCT_CATEGORY_GROUPS,
};

function strings(values: readonly unknown[]): string[] {
  return values.filter((value): value is string => typeof value === "string" && value.length > 0);
}

export class D1ProductCatalogSearch implements ProductCatalogSearch, SupportVocabularySource {
  private readonly vocabularyIndex: D1SupportVocabularyIndex;

  constructor(
    private readonly db: D1Database,
    private readonly groups: Pick<SupportProductCategoryGroupSource, "load"> = DEFAULT_GROUPS,
  ) {
    this.vocabularyIndex = new D1SupportVocabularyIndex(db);
  }

  async searchVisible(
    query: ProductQuery,
    limit: number = PRODUCT_CATALOG_SEARCH_LIMIT,
  ): Promise<VisibleProduct[]> {
    if (query.terms.length === 0 && query.categories.length === 0) {
      return [];
    }

    const requested = Number.isFinite(limit) ? Math.trunc(limit) : PRODUCT_CATALOG_SEARCH_LIMIT;
    const bounded = Math.max(1, Math.min(requested, PRODUCT_CATALOG_PRICE_SEARCH_LIMIT));
    const result = await this.db.prepare(SEARCH_SQL).bind(PRODUCT_CATALOG_SCAN_LIMIT).all();
    const rows = result.results as ProductRow[];
    const effectiveQuery = await this.correctQuery(query, rows);
    const products: VisibleProduct[] = [];

    for (const raw of rows) {
      const product = this.mapRow(raw);

      if (
        !matchesProductQuery(
          `${product.productName} ${product.productDescription ?? ""}`,
          effectiveQuery,
        )
      ) {
        continue;
      }

      products.push(product);

      if (products.length >= bounded) break;
    }

    return products;
  }

  async load(): Promise<SupportVocabulary> {
    try {
      const indexed = await this.vocabularyIndex.loadVocabulary();

      if (indexed !== null) {
        const groups = await this.loadGroups();

        const categoryTerms = buildSupportVocabulary({
          productNames: [],
          categoryNames: [
            ...productCategoryGroupKeywords(groups),
            ...productCategoryGroupLabels(groups),
          ],
          businessNames: [],
        }).terms;

        return {
          terms: new Set([...indexed.terms, ...categoryTerms]),
          businessNames: indexed.businessNames,
        };
      }
    } catch {
      // Fall back to live catalog derivation when the index is absent or unreadable.
    }

    return this.liveVocabulary();
  }

  private async correctQuery(
    query: ProductQuery,
    rows: readonly ProductRow[],
  ): Promise<ProductQuery> {
    if (query.terms.length === 0) {
      return query;
    }

    const terms: string[] = [];
    let liveVocabulary: SupportVocabulary | null = null;
    let indexHasEntries: boolean | null = null;

    for (const term of query.terms) {
      let corrected: string | null = null;

      try {
        indexHasEntries ??= await this.vocabularyIndex.hasEntries();

        if (indexHasEntries) {
          const candidates = await this.vocabularyIndex.candidates(term);

          if (candidates.length > 0) {
            corrected = correctTermWithVocabulary(term, {
              terms: new Set(candidates),
              businessNames: [],
            });
          }
        } else {
          liveVocabulary ??= await this.liveVocabulary(rows);
          corrected = correctTermWithVocabulary(term, liveVocabulary);
        }
      } catch {
        try {
          liveVocabulary ??= await this.liveVocabulary(rows);
          corrected = correctTermWithVocabulary(term, liveVocabulary);
        } catch {
          corrected = null;
        }
      }

      const effective = corrected ?? term;

      if (!terms.includes(effective)) {
        terms.push(effective);
      }
    }

    return { ...query, terms };
  }

  private async loadGroups() {
    try {
      const groups = await this.groups.load();

      return groups.length > 0 ? groups : DEFAULT_PRODUCT_CATEGORY_GROUPS;
    } catch {
      return DEFAULT_PRODUCT_CATEGORY_GROUPS;
    }
  }

  private async liveVocabulary(rows?: readonly ProductRow[]): Promise<SupportVocabulary> {
    const productRows =
      rows ??
      ((await this.db.prepare(SEARCH_SQL).bind(PRODUCT_CATALOG_SCAN_LIMIT).all())
        .results as ProductRow[]);

    const [serviceResult, businessResult, groups] = await Promise.all([
      this.db.prepare(LIVE_SERVICES_SQL).bind(PRODUCT_CATALOG_SCAN_LIMIT).all(),
      this.db.prepare(LIVE_BUSINESSES_SQL).bind(PRODUCT_CATALOG_SCAN_LIMIT).all(),
      this.loadGroups(),
    ]);

    const serviceNames: string[] = [];
    const serviceDescriptions: string[] = [];

    for (const raw of serviceResult.results as ServiceRow[]) {
      serviceNames.push(...strings([raw.service_name]));
      serviceDescriptions.push(...strings([raw.service_description]));
    }

    const businessNames: string[] = [...productRows.map((row) => row.business_name)];

    const categoryNames: string[] = [
      ...productCategoryGroupKeywords(groups),
      ...productCategoryGroupLabels(groups),
      ...productRows.map((row) => row.category),
    ];

    for (const raw of businessResult.results as BusinessVocabularyRow[]) {
      businessNames.push(...strings([raw.business_name]));
      categoryNames.push(
        ...strings([raw.category, raw.subcategory, raw.category_other, raw.subcategory_other]),
      );
    }

    return buildSupportVocabulary({
      productNames: productRows.map((product) => product.name),
      productDescriptions: strings(productRows.map((product) => product.description)),
      serviceNames,
      serviceDescriptions,
      categoryNames,
      businessNames,
    });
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
