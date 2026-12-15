import { DatabaseSync } from "node:sqlite";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { BackfillSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/backfill-support-catalog";
import { RetrieveSupportCatalog } from "@aqui-suena/api/domain/support/catalog/use-cases/retrieve-support-catalog";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { D1SupportCatalogSource } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-source";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

function vector(position: number): number[] {
  return Array.from({ length: 768 }, (_, index) => (index === position ? 1 : 0));
}

class FakeEmbedding implements MediaEmbeddingModel {
  model = "@cf/google/embeddinggemma-2";

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    return input.text.includes("Taco de pastor") ? vector(0) : vector(1);
  }

  async embedQuery(text: string): Promise<number[]> {
    return text.includes("cenar") ? vector(0) : vector(1);
  }

  async embedImage(_image: MediaEmbeddingImage): Promise<number[]> {
    return vector(1);
  }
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
      ('prod-pastor', 'biz-tacos', 'Taco de pastor', 'Con piña', 2500, 1700000000),
      ('prod-hidden', 'biz-hidden', 'Taco de pastor oculto', 'No visible', 2000, 1700000000);
  `);

  const db = createNodeSqliteD1(database);
  const index = new D1SupportCatalogEmbeddings(db);
  const embedding = new FakeEmbedding();

  return {
    db,
    index,
    embedding,
    backfill: new BackfillSupportCatalog({
      source: new D1SupportCatalogSource(db),
      index,
      embedding,
    }),
    retriever: new RetrieveSupportCatalog({ candidates: index, embedding }),
    products: new D1ProductCatalogSearch(db),
  };
}

describe("support catalog semantic retrieval on local SQLite", () => {
  it("backfills, retrieves visible entries and resolves structured product facts", async () => {
    const { backfill, retriever, products } = fixture();

    await backfill.execute();

    const matches = await retriever.retrieve({ text: "algo para cenar" });

    expect(matches.map((match) => match.targetId)).toEqual(["prod-pastor"]);
    expect(matches[0]).toMatchObject({ kind: "product", businessId: "biz-tacos" });

    const visible = await products.listVisibleByIds?.([matches[0]?.targetId ?? ""]);

    expect(visible).toEqual([
      {
        accountId: "acc-1",
        businessId: "biz-tacos",
        businessName: "Taquería Casa Rosa",
        businessCategory: "food",
        businessAddress: null,
        businessPhone: null,
        productId: "prod-pastor",
        productName: "Taco de pastor",
        productDescription: "Con piña",
        productPrice: 2500,
      },
    ]);
    expect(await products.searchVisible(productQuery("taco"))).toHaveLength(1);
  });

  it("keeps old embedding models out of retrieval until backfill re-embeds them", async () => {
    const { backfill, retriever, embedding } = fixture();

    await backfill.execute();
    embedding.model = "@cf/new/model";

    expect(await retriever.retrieve({ text: "algo para cenar" })).toEqual([]);

    const result = await backfill.execute();

    expect(result.embedded).toBe(2);
    expect(await retriever.retrieve({ text: "algo para cenar" })).toHaveLength(1);
  });
});
