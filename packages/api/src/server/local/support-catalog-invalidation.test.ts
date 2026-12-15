import { DatabaseSync } from "node:sqlite";
import type { SupportCatalogStoredEntry } from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { createD1Repositories } from "@aqui-suena/api/server/composition/repositories";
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
  `);

  const db = createNodeSqliteD1(database);

  return {
    db,
    repositories: createD1Repositories(db),
    embeddings: new D1SupportCatalogEmbeddings(db),
  };
}

function entry(
  kind: "product" | "business",
  targetId: string,
  businessId: string,
): SupportCatalogStoredEntry {
  return {
    kind,
    targetId,
    businessId,
    document: "document",
    embedding: vector(0),
    embeddingModel: "@cf/google/embeddinggemma-2",
    contentHash: "hash",
  };
}

describe("support catalog embedding invalidation on directory writes", () => {
  it("removes business embeddings after product, service and business mutations", async () => {
    const { repositories, embeddings } = fixture();

    const business = await repositories.business.create({
      accountId: "acc-1",
      name: "Sushi Go",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "America/Mexico_City",
      delivery: false,
    });

    const product = await repositories.product.create({
      businessId: business.id,
      name: "Sushi de salmón",
      description: "Fresco",
      price: 12000,
    });

    const service = await repositories.service.create({
      businessId: business.id,
      name: "Entrega a domicilio",
      description: null,
      basePrice: null,
    });

    const seed = async () => {
      await embeddings.saveChanges({
        upsert: [
          entry("business", business.id, business.id),
          entry("product", product.id, business.id),
        ],
        remove: [],
      });
    };

    await seed();
    await repositories.product.update(product.id, { name: "Roll vegano" });
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);

    await seed();
    await repositories.service.update(service.id, { name: "Para llevar" });
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);

    await seed();
    await repositories.business.update(business.id, {
      hiddenAt: new Date("2026-12-14T00:00:00Z"),
    });
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);

    await seed();
    await repositories.product.delete(product.id);
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);

    await seed();
    await repositories.service.delete(service.id);
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);

    await seed();
    await repositories.business.delete(business.id);
    expect(await embeddings.listByBusiness(business.id)).toEqual([]);
  });
});
