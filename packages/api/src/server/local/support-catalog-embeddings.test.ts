import { DatabaseSync } from "node:sqlite";
import type { SupportCatalogStoredEntry } from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { D1SupportCatalogSource } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-source";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

function vector(position: number): number[] {
  return Array.from({ length: 768 }, (_, index) => (index === position ? 1 : 0));
}

function fixture() {
  const database = new DatabaseSync(":memory:");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1700000000, 1700000000);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES
      ('biz-tacos', 'acc-1', 'Taquería Casa Rosa', 'food', 'America/Mexico_City', 1700000000, 1700000000),
      ('biz-hidden', 'acc-1', 'Taquería Oculta', 'food', 'America/Mexico_City', 1700000000, 1700000000);
    UPDATE businesses SET hidden_at = 1700000000 WHERE id = 'biz-hidden';
    INSERT INTO products (id, business_id, name, description, price, created_at)
    VALUES
      ('prod-taco', 'biz-tacos', 'Taco de pastor', 'Con piña', 2500, 1700000000),
      ('prod-hidden', 'biz-hidden', 'Taco oculto', 'No visible', 2000, 1700000000);
    INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at)
    VALUES
      ('svc-evento', 'biz-tacos', 'Taquiza para eventos', 'Incluye bebidas', 50000, 1700000000, 1700000000);
  `);

  const db = createNodeSqliteD1(database);

  return {
    database,
    db,
    source: new D1SupportCatalogSource(db),
    embeddings: new D1SupportCatalogEmbeddings(db),
  };
}

function storedEntry(
  kind: "product" | "business",
  targetId: string,
  businessId: string,
  overrides: Partial<SupportCatalogStoredEntry> = {},
): SupportCatalogStoredEntry {
  return {
    kind,
    targetId,
    businessId,
    document: `${kind}: ${targetId}`,
    embedding: vector(0),
    embeddingModel: "@cf/google/embeddinggemma-2",
    contentHash: `hash-${targetId}`,
    ...overrides,
  };
}

describe("D1SupportCatalogSource", () => {
  it("lists visible businesses with products and services in cursor order", async () => {
    const { source } = fixture();

    const page = await source.listVisibleBusinesses({ limit: 10 });

    expect(page.businesses).toEqual([
      {
        id: "biz-tacos",
        name: "Taquería Casa Rosa",
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
        products: [
          {
            id: "prod-taco",
            name: "Taco de pastor",
            description: "Con piña",
          },
        ],
        services: [
          {
            id: "svc-evento",
            name: "Taquiza para eventos",
            description: "Incluye bebidas",
          },
        ],
      },
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it("pages through businesses with a cursor", async () => {
    const { database, source } = fixture();

    database.exec(`
      INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
      VALUES ('biz-z', 'acc-1', 'Zapatería Z', 'trades', 'America/Mexico_City', 1700000000, 1700000000);
    `);

    const first = await source.listVisibleBusinesses({ limit: 1 });

    expect(first.businesses.map((business) => business.id)).toEqual(["biz-tacos"]);
    expect(first.nextCursor).toBe("biz-tacos");

    const second = await source.listVisibleBusinesses({
      cursor: first.nextCursor ?? undefined,
      limit: 1,
    });

    expect(second.businesses.map((business) => business.id)).toEqual(["biz-z"]);
    expect(second.nextCursor).toBeNull();
  });
});

describe("D1SupportCatalogEmbeddings", () => {
  it("stores entries and returns candidates excluding hidden businesses and deleted products", async () => {
    const { database, embeddings } = fixture();

    await embeddings.saveChanges({
      upsert: [
        storedEntry("product", "prod-taco", "biz-tacos", {
          document: "business: Taquería Casa Rosa\nproduct: Taco de pastor",
          embedding: vector(0),
        }),
        storedEntry("business", "biz-tacos", "biz-tacos", {
          document: "business: Taquería Casa Rosa",
          embedding: vector(1),
        }),
        storedEntry("product", "prod-hidden", "biz-hidden"),
        storedEntry("product", "prod-gone", "biz-tacos"),
      ],
      remove: [],
    });

    const all = await embeddings.list({
      limit: 10,
      embeddingModel: "@cf/google/embeddinggemma-2",
    });

    expect(all.map((entry) => entry.targetId)).toEqual(["biz-tacos", "prod-taco"]);
    expect(all.find((entry) => entry.targetId === "prod-taco")?.embedding).toEqual(vector(0));

    const products = await embeddings.list({
      limit: 10,
      embeddingModel: "@cf/google/embeddinggemma-2",
      kind: "product",
    });

    expect(products.map((entry) => entry.targetId)).toEqual(["prod-taco"]);

    database.exec("DELETE FROM products WHERE id = 'prod-taco'");

    expect(
      await embeddings.list({ limit: 10, embeddingModel: "@cf/google/embeddinggemma-2" }),
    ).toEqual([expect.objectContaining({ kind: "business", targetId: "biz-tacos" })]);
  });

  it("filters old embedding models and orders candidates deterministically", async () => {
    const { embeddings } = fixture();

    await embeddings.saveChanges({
      upsert: [
        storedEntry("product", "prod-taco", "biz-tacos"),
        storedEntry("business", "biz-tacos", "biz-tacos", {
          embeddingModel: "@cf/old/model",
        }),
      ],
      remove: [],
    });

    const current = await embeddings.list({
      limit: 10,
      embeddingModel: "@cf/google/embeddinggemma-2",
    });

    const old = await embeddings.list({ limit: 10, embeddingModel: "@cf/old/model" });

    expect(current.map((entry) => entry.targetId)).toEqual(["prod-taco"]);
    expect(old.map((entry) => entry.targetId)).toEqual(["biz-tacos"]);
  });

  it("loads entries by business, replaces stale rows and removes a business", async () => {
    const { embeddings } = fixture();

    await embeddings.saveChanges({
      upsert: [
        storedEntry("product", "prod-taco", "biz-tacos"),
        storedEntry("business", "biz-tacos", "biz-tacos"),
      ],
      remove: [],
    });

    expect(
      (await embeddings.listByBusiness("biz-tacos")).map((entry) => entry.targetId).sort(),
    ).toEqual(["biz-tacos", "prod-taco"]);

    await embeddings.saveChanges({
      upsert: [storedEntry("product", "prod-taco", "biz-tacos", { contentHash: "updated" })],
      remove: [{ kind: "business", targetId: "biz-tacos" }],
    });

    const afterChange = await embeddings.listByBusiness("biz-tacos");

    expect(afterChange).toHaveLength(1);
    expect(afterChange[0]).toMatchObject({ targetId: "prod-taco", contentHash: "updated" });

    await embeddings.removeBusiness("biz-tacos");

    expect(await embeddings.listByBusiness("biz-tacos")).toEqual([]);
  });
});
