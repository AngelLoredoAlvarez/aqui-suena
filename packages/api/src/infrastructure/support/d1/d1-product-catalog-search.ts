import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type {
  ProductCatalogSearch,
  VisibleProduct,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import {
  PRODUCT_CATALOG_CATEGORY_OFFERINGS_LIMIT,
  PRODUCT_CATALOG_LOOKUP_LIMIT,
  PRODUCT_CATALOG_PRICE_SEARCH_LIMIT,
  PRODUCT_CATALOG_SCAN_LIMIT,
  PRODUCT_CATALOG_SEARCH_LIMIT,
} from "@aqui-suena/api/domain/support/answer/product-catalog";
import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  productCategoryGroupKeywords,
  productCategoryGroupLabels,
  type SupportProductCategoryGroupSource,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  mapProductQueryTerms,
  productQueryTerms,
} from "@aqui-suena/api/domain/support/answer/support-product-query-correction";
import { selectProductsByBusinessQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  buildSupportVocabulary,
  correctTermWithVocabulary,
  isKnownVocabularyTerm,
  type SupportVocabulary,
  type SupportVocabularySource,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import type { SupportLearnedVariantSource } from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { DEFAULT_SUPPORT_FEEDBACK_POLICY } from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";

const SEARCH_SQL = `SELECT p.id, p.business_id, b.account_id, p.name, p.description, p.price,
  b.name AS business_name, b.category, b.address, b.phone
  FROM products p
  JOIN businesses b ON b.id = p.business_id
  WHERE b.hidden_at IS NULL
  ORDER BY b.name COLLATE NOCASE, p.name COLLATE NOCASE, p.id
  LIMIT ?`;

const LOOKUP_SQL = `SELECT p.id, p.business_id, b.account_id, p.name, p.description, p.price,
  b.name AS business_name, b.category, b.address, b.phone
  FROM products p
  JOIN businesses b ON b.id = p.business_id
  WHERE b.hidden_at IS NULL AND p.id IN (%s)
  ORDER BY b.name COLLATE NOCASE, p.name COLLATE NOCASE, p.id`;

const CATEGORY_OFFERINGS_SQL = `SELECT name FROM (
  SELECT p.name AS name
  FROM products p
  JOIN businesses b ON b.id = p.business_id
  WHERE b.hidden_at IS NULL AND b.category = ?
  UNION
  SELECT s.name AS name
  FROM services s
  JOIN businesses b ON b.id = s.business_id
  WHERE b.hidden_at IS NULL AND b.category = ?
)
ORDER BY name COLLATE NOCASE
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

type OfferingRow = {
  name?: unknown;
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

type VocabularyCorrectionState = {
  liveVocabulary: SupportVocabulary | null;
  indexHasEntries: boolean | null;
  learnedVariants: ReadonlyMap<string, string> | null;
};

export type D1ProductCatalogSearchOptions = {
  readonly learnedVariants?: SupportLearnedVariantSource;
  readonly flags?: Pick<FeatureFlags, "isEnabled">;
  readonly now?: () => Date;
};

const DEFAULT_GROUPS: SupportProductCategoryGroupSource = {
  load: async () => DEFAULT_PRODUCT_CATEGORY_GROUPS,
};

function strings(values: readonly unknown[]): string[] {
  return values.filter((value): value is string => typeof value === "string" && value.length > 0);
}

export class D1ProductCatalogSearch implements ProductCatalogSearch, SupportVocabularySource {
  private readonly vocabularyIndex: D1SupportVocabularyIndex;
  private readonly now: () => Date;

  constructor(
    private readonly db: D1Database,
    private readonly groups: Pick<SupportProductCategoryGroupSource, "load"> = DEFAULT_GROUPS,
    private readonly options: D1ProductCatalogSearchOptions = {},
  ) {
    this.vocabularyIndex = new D1SupportVocabularyIndex(db);
    this.now = options.now ?? (() => new Date());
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
    const candidates = rows.map((raw) => {
      const product = this.mapRow(raw);

      return {
        businessId: product.businessId,
        text: `${product.productName}\n${product.productDescription ?? ""}`,
        value: product,
      };
    });

    return selectProductsByBusinessQuery(candidates, effectiveQuery, bounded);
  }

  async listVisibleByIds(ids: readonly string[]): Promise<VisibleProduct[]> {
    if (ids.length === 0 || ids.length > PRODUCT_CATALOG_LOOKUP_LIMIT) {
      return [];
    }

    const unique = [...new Set(ids)];

    const placeholders = unique.map(() => "?").join(", ");

    const result = await this.db
      .prepare(LOOKUP_SQL.replace("%s", placeholders))
      .bind(...unique)
      .all();

    return (result.results as ProductRow[]).map((row) => this.mapRow(row));
  }

  async listVisibleCategoryOfferings(
    category: BusinessCategory,
    limit: number = PRODUCT_CATALOG_CATEGORY_OFFERINGS_LIMIT,
  ): Promise<readonly string[]> {
    const requested = Number.isFinite(limit)
      ? Math.trunc(limit)
      : PRODUCT_CATALOG_CATEGORY_OFFERINGS_LIMIT;

    const bounded = Math.max(1, Math.min(requested, PRODUCT_CATALOG_CATEGORY_OFFERINGS_LIMIT));

    const result = await this.db
      .prepare(CATEGORY_OFFERINGS_SQL)
      .bind(category, category, bounded)
      .all();

    const names: string[] = [];
    const seen = new Set<string>();

    for (const row of result.results as OfferingRow[]) {
      const name = typeof row.name === "string" ? row.name.trim() : "";

      if (name.length === 0) {
        continue;
      }

      const key = foldForMatch(name);

      if (key.length === 0 || seen.has(key)) {
        continue;
      }

      seen.add(key);
      names.push(name);
    }

    return names;
  }

  async load(): Promise<SupportVocabulary> {
    const vocabulary = await this.resolveVocabulary();

    return this.withLearnedVariants(vocabulary);
  }

  private async resolveVocabulary(): Promise<SupportVocabulary> {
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

  private async learnedVariantsEnabled(): Promise<boolean> {
    if (this.options.flags === undefined) {
      return false;
    }

    try {
      return await this.options.flags.isEnabled("supportLearnedVariants");
    } catch {
      return false;
    }
  }

  private async withLearnedVariants(vocabulary: SupportVocabulary): Promise<SupportVocabulary> {
    if (!(await this.learnedVariantsEnabled()) || this.options.learnedVariants === undefined) {
      return vocabulary;
    }

    try {
      const rows = await this.options.learnedVariants.loadLearnedVariants({
        now: this.now(),
        limit: DEFAULT_SUPPORT_FEEDBACK_POLICY.maxLearnedVariants,
      });

      const variants = new Map<string, string>();

      for (const row of rows) {
        if (
          row.variant.length === 0 ||
          row.variant === row.canonical ||
          !vocabulary.terms.has(row.canonical) ||
          isKnownVocabularyTerm(row.variant, vocabulary)
        ) {
          continue;
        }

        variants.set(row.variant, row.canonical);
      }

      return variants.size === 0 ? vocabulary : { ...vocabulary, variants };
    } catch {
      return vocabulary;
    }
  }

  private async correctQuery(
    query: ProductQuery,
    rows: readonly ProductRow[],
  ): Promise<ProductQuery> {
    if (query.terms.length === 0) {
      return query;
    }

    const state: VocabularyCorrectionState = {
      liveVocabulary: null,
      indexHasEntries: null,
      learnedVariants: null,
    };

    const corrections = new Map<string, string>();

    for (const term of productQueryTerms(query)) {
      corrections.set(term, await this.correctTerm(term, rows, state));
    }

    return mapProductQueryTerms(query, (term) => corrections.get(term) ?? term);
  }

  private async correctTerm(
    term: string,
    rows: readonly ProductRow[],
    state: VocabularyCorrectionState,
  ): Promise<string> {
    const learned = await this.correctTermWithLearnedVariant(term, rows, state);

    if (learned !== null) {
      return learned;
    }

    let corrected: string | null = null;

    try {
      state.indexHasEntries ??= await this.vocabularyIndex.hasEntries();

      if (state.indexHasEntries) {
        const candidates = await this.vocabularyIndex.candidates(term);

        if (candidates.length > 0) {
          corrected = correctTermWithVocabulary(term, {
            terms: new Set(candidates),
            businessNames: [],
          });
        }
      } else {
        state.liveVocabulary ??= await this.liveVocabulary(rows);
        corrected = correctTermWithVocabulary(term, state.liveVocabulary);
      }
    } catch {
      try {
        state.liveVocabulary ??= await this.liveVocabulary(rows);
        corrected = correctTermWithVocabulary(term, state.liveVocabulary);
      } catch {
        corrected = null;
      }
    }

    return corrected ?? term;
  }

  private async correctTermWithLearnedVariant(
    term: string,
    rows: readonly ProductRow[],
    state: VocabularyCorrectionState,
  ): Promise<string | null> {
    if (this.options.learnedVariants === undefined || !(await this.learnedVariantsEnabled())) {
      return null;
    }

    try {
      if (state.learnedVariants === null) {
        const entries = await this.options.learnedVariants.loadLearnedVariants({
          now: this.now(),
          limit: DEFAULT_SUPPORT_FEEDBACK_POLICY.maxLearnedVariants,
        });

        state.learnedVariants = new Map(
          entries.map((entry) => [entry.variant, entry.canonical] as const),
        );
      }

      const normalized = foldForMatch(term);

      const canonical = state.learnedVariants.get(normalized);

      if (canonical === undefined || canonical === normalized) {
        return null;
      }

      state.indexHasEntries ??= await this.vocabularyIndex.hasEntries();

      if (state.indexHasEntries) {
        const canonicalCandidates = await this.vocabularyIndex.candidates(canonical);

        if (!canonicalCandidates.includes(canonical)) {
          return null;
        }

        const variantCandidates = await this.vocabularyIndex.candidates(normalized);

        if (variantCandidates.includes(normalized)) {
          return null;
        }

        return canonical;
      }

      state.liveVocabulary ??= await this.liveVocabulary(rows);

      if (
        !state.liveVocabulary.terms.has(canonical) ||
        isKnownVocabularyTerm(normalized, state.liveVocabulary)
      ) {
        return null;
      }

      return canonical;
    } catch {
      return null;
    }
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
