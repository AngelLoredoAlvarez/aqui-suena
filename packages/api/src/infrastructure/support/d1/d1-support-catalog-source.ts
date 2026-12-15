import type {
  SupportCatalogSource,
  SupportCatalogSourcePage,
  SupportCatalogSourceQuery,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";

type BusinessRow = {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  category_other: string | null;
  subcategory_other: string | null;
};

type ProductRow = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
};

type ServiceRow = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
};

type CatalogProduct = {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
};

type CatalogService = {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
};

const BUSINESS_COLUMNS = "id, name, category, subcategory, category_other, subcategory_other";

export class D1SupportCatalogSource implements SupportCatalogSource {
  constructor(private readonly db: D1Database) {}

  async listVisibleBusinesses(query: SupportCatalogSourceQuery): Promise<SupportCatalogSourcePage> {
    const limit = Math.max(1, Math.trunc(query.limit));

    const result =
      query.cursor === undefined
        ? await this.db
            .prepare(
              `SELECT ${BUSINESS_COLUMNS} FROM businesses
              WHERE hidden_at IS NULL
              ORDER BY id
              LIMIT ?`,
            )
            .bind(limit + 1)
            .all()
        : await this.db
            .prepare(
              `SELECT ${BUSINESS_COLUMNS} FROM businesses
              WHERE hidden_at IS NULL AND id > ?
              ORDER BY id
              LIMIT ?`,
            )
            .bind(query.cursor, limit + 1)
            .all();

    const rows = result.results as BusinessRow[];
    const hasMore = rows.length > limit;
    const batch = rows.slice(0, limit);
    const ids = batch.map((row) => row.id);

    if (ids.length === 0) {
      return { businesses: [], nextCursor: null };
    }

    const placeholders = ids.map(() => "?").join(", ");

    const [productResult, serviceResult] = await Promise.all([
      this.db
        .prepare(
          `SELECT id, business_id, name, description FROM products
          WHERE business_id IN (${placeholders})
          ORDER BY business_id, id`,
        )
        .bind(...ids)
        .all(),
      this.db
        .prepare(
          `SELECT id, business_id, name, description FROM services
          WHERE business_id IN (${placeholders})
          ORDER BY business_id, id`,
        )
        .bind(...ids)
        .all(),
    ]);

    const products = new Map<string, CatalogProduct[]>();
    const services = new Map<string, CatalogService[]>();

    for (const raw of productResult.results as ProductRow[]) {
      const list = products.get(raw.business_id) ?? [];

      list.push({ id: raw.id, name: raw.name, description: raw.description });
      products.set(raw.business_id, list);
    }

    for (const raw of serviceResult.results as ServiceRow[]) {
      const list = services.get(raw.business_id) ?? [];

      list.push({ id: raw.id, name: raw.name, description: raw.description });
      services.set(raw.business_id, list);
    }

    return {
      businesses: batch.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        subcategory: row.subcategory,
        categoryOther: row.category_other,
        subcategoryOther: row.subcategory_other,
        products: products.get(row.id) ?? [],
        services: services.get(row.id) ?? [],
      })),
      nextCursor: hasMore ? (batch.at(-1)?.id ?? null) : null,
    };
  }
}
