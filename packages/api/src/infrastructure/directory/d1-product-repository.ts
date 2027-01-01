import type {
  CreateProductInput,
  ListProductsByBusinessInput,
  Product,
  ProductRepository,
  UpdateProductInput,
} from "@aqui-suena/api/domain/directory/model/product";
import { placeholders, selectInChunks } from "@aqui-suena/api/infrastructure/d1/d1-batch";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import type { OffsetPage } from "@aqui-suena/api/shared/pagination/page";
import { paginateOffset } from "@aqui-suena/api/shared/pagination/page";

type ProductRow = {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  created_at: number;
};

export class D1ProductRepository implements ProductRepository {
  constructor(private readonly db: D1Database) {}

  async getById(id: string): Promise<Product | null> {
    const row = await this.db
      .prepare(
        "SELECT id, business_id, name, description, price, created_at FROM products WHERE id = ?",
      )
      .bind(id)
      .first();

    return row ? this.mapRow(row as ProductRow) : null;
  }

  async listByBusiness(input: ListProductsByBusinessInput): Promise<OffsetPage<Product>> {
    const results = await this.db
      .prepare(
        `SELECT id, business_id, name, description, price, created_at
        FROM products
        WHERE business_id = ?
        ORDER BY created_at, id
        LIMIT ?
        OFFSET ?`,
      )
      .bind(input.businessId, input.limit, input.offset)
      .all();

    return paginateOffset(
      results.results.map((row) => this.mapRow(row as ProductRow)),
      input.limit,
      input.offset,
    );
  }

  async listAllByBusiness(businessId: string): Promise<Product[]> {
    const results = await this.db
      .prepare(
        "SELECT id, business_id, name, description, price, created_at FROM products WHERE business_id = ?",
      )
      .bind(businessId)
      .all();

    return results.results.map((row) => this.mapRow(row as ProductRow));
  }

  async listAllByBusinesses(businessIds: readonly string[]): Promise<Product[]> {
    const products: Product[] = [];

    for (const chunk of selectInChunks(businessIds)) {
      const results = await this.db
        .prepare(
          `SELECT id, business_id, name, description, price, created_at
          FROM products
          WHERE business_id IN (${placeholders(chunk.length)})
          ORDER BY business_id`,
        )
        .bind(...chunk)
        .all();

      products.push(...results.results.map((row) => this.mapRow(row as ProductRow)));
    }

    return products;
  }

  async create(input: CreateProductInput): Promise<Product> {
    const id = crypto.randomUUID();
    const now = toEpoch(new Date());
    const result = await this.db
      .prepare(
        `INSERT INTO products (id, business_id, name, description, price, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, input.businessId, input.name, input.description, input.price, now)
      .run();

    if (!result.success) {
      throw new Error("Failed to create product");
    }

    return this.mapRow({
      id,
      business_id: input.businessId,
      name: input.name,
      description: input.description,
      price: input.price,
      created_at: now,
    });
  }

  async update(id: string, input: UpdateProductInput): Promise<Product | null> {
    const current = await this.getById(id);

    if (!current) return null;

    const updated: Product = {
      ...current,
      name: input.name ?? current.name,
      description: input.description !== undefined ? input.description : current.description,
      price: input.price ?? current.price,
    };

    const result = await this.db
      .prepare("UPDATE products SET name = ?, description = ?, price = ? WHERE id = ?")
      .bind(updated.name, updated.description, updated.price, id)
      .run();

    if (!result.success) {
      throw new Error("Failed to update product");
    }

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.prepare("DELETE FROM products WHERE id = ?").bind(id).run();

    return result.success && (result.meta?.changes ?? 0) > 0;
  }

  private mapRow(row: ProductRow): Product {
    return {
      id: row.id,
      businessId: row.business_id,
      name: row.name,
      description: row.description,
      price: row.price,
      createdAt: new Date(row.created_at * 1000),
    };
  }
}
