import { MEDIA_EMBEDDING_DIMENSIONS } from "@aqui-suena/api/domain/support/media/media-insight";
import { encodeMediaEmbedding } from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { D1SupportCatalogEmbeddings } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-embeddings";
import { DataIntegrityError, ValidationError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const EMBEDDING = Array.from({ length: MEDIA_EMBEDDING_DIMENSIONS }, (_, index) => index % 64);

function storedRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: "business",
    target_id: "biz-1",
    business_id: "biz-1",
    document: "business: Taquería Casa Rosa",
    embedding: encodeMediaEmbedding(EMBEDDING),
    embedding_model: "bge-m3",
    content_hash: "hash-1",
    ...overrides,
  };
}

describe("D1SupportCatalogEmbeddings", () => {
  it("lists candidates with and without a kind filter", async () => {
    const fake = new FakeD1Database(() => ({ all: [storedRow()] }));
    const index = new D1SupportCatalogEmbeddings(fake.db);

    const candidates = await index.list({ embeddingModel: "bge-m3", limit: 5 });

    expect(candidates).toEqual([
      {
        kind: "business",
        targetId: "biz-1",
        businessId: "biz-1",
        document: "business: Taquería Casa Rosa",
        embedding: EMBEDDING,
      },
    ]);

    const firstSql = normalizeSql(fake.statements[0]?.sql);

    expect(firstSql).toContain("FROM support_catalog_embeddings e");
    expect(firstSql).not.toContain("AND e.kind = ?");
    expect(firstSql).toContain("ORDER BY e.updated_at DESC, e.kind, e.target_id LIMIT ?");
    expect(fake.statements[0]?.params).toEqual(["bge-m3", 5]);

    await index.list({ embeddingModel: "bge-m3", limit: 2, kind: "product" });

    const filtered = normalizeSql(fake.statements[1]?.sql);

    expect(filtered).toContain("AND e.kind = ?");
    expect(fake.statements[1]?.params).toEqual(["bge-m3", "product", 2]);
  });

  it("maps stored entries for a business", async () => {
    const fake = new FakeD1Database(() => ({
      all: [storedRow({ kind: "product", target_id: "p1" })],
    }));

    const entries = await new D1SupportCatalogEmbeddings(fake.db).listByBusiness("biz-1");

    expect(entries).toEqual([
      {
        kind: "product",
        targetId: "p1",
        businessId: "biz-1",
        document: "business: Taquería Casa Rosa",
        embedding: EMBEDDING,
        embeddingModel: "bge-m3",
        contentHash: "hash-1",
      },
    ]);
    expect(fake.statements[0]?.params).toEqual(["biz-1"]);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("WHERE business_id = ?");
  });

  it("rejects rows with invalid persisted fields", async () => {
    const missingEmbedding = new FakeD1Database(() => ({
      all: [storedRow({ embedding: null })],
    }));

    await expect(
      new D1SupportCatalogEmbeddings(missingEmbedding.db).list({
        embeddingModel: "bge-m3",
        limit: 1,
      }),
    ).rejects.toBeInstanceOf(DataIntegrityError);

    const missingDocument = new FakeD1Database(() => ({ all: [storedRow({ document: null })] }));

    await expect(
      new D1SupportCatalogEmbeddings(missingDocument.db).list({
        embeddingModel: "bge-m3",
        limit: 1,
      }),
    ).rejects.toBeInstanceOf(DataIntegrityError);

    const unknownKind = new FakeD1Database(() => ({ all: [storedRow({ kind: "other" })] }));

    await expect(
      new D1SupportCatalogEmbeddings(unknownKind.db).list({ embeddingModel: "bge-m3", limit: 1 }),
    ).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("does nothing when there are no changes to persist", async () => {
    const fake = new FakeD1Database();

    await new D1SupportCatalogEmbeddings(fake.db).saveChanges({ upsert: [], remove: [] });

    expect(fake.statements).toHaveLength(0);
  });

  it("removes stale entries and upserts in bounded chunks", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const upsert = Array.from({ length: 9 }, (_, index) => ({
      kind: "product" as const,
      targetId: `prod-${index}`,
      businessId: "biz-1",
      document: `business: Taquería Casa Rosa\nproduct: Producto ${index}`,
      embedding: EMBEDDING,
      embeddingModel: "bge-m3",
      contentHash: `hash-${index}`,
    }));

    await new D1SupportCatalogEmbeddings(fake.db).saveChanges({
      upsert,
      remove: [{ kind: "product", targetId: "prod-old" }],
    });

    const statements = fake.statements.map((statement) => normalizeSql(statement.sql));

    expect(statements).toHaveLength(3);
    expect(statements[0]).toBe(
      "DELETE FROM support_catalog_embeddings WHERE kind = ? AND target_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["product", "prod-old"]);

    expect(statements[1]).toContain("INSERT INTO support_catalog_embeddings");
    expect(statements[1]).toContain("ON CONFLICT(kind, target_id) DO UPDATE SET");
    expect(fake.statements[1]?.params).toHaveLength(8 * 8);

    expect((statements[2] ?? "").match(/\(\?, \?, \?, \?, \?, \?, \?, \?\)/gu)).toHaveLength(1);
    expect(fake.statements[2]?.params).toHaveLength(8);
    expect(fake.statements[2]?.params[0]).toBe("product");
    expect(fake.statements[2]?.params[1]).toBe("prod-8");
    expect(fake.statements[2]?.params[4]).toBeInstanceOf(ArrayBuffer);
    expect(typeof fake.statements[2]?.params[7]).toBe("number");
  });

  it("rejects an embedding with the wrong dimensions", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    await expect(
      new D1SupportCatalogEmbeddings(fake.db).saveChanges({
        upsert: [
          {
            kind: "business",
            targetId: "biz-1",
            businessId: "biz-1",
            document: "business: Taquería Casa Rosa",
            embedding: [1, 2, 3],
            embeddingModel: "bge-m3",
            contentHash: "hash-1",
          },
        ],
        remove: [],
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("deletes every entry of a business", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 2 } }));

    await new D1SupportCatalogEmbeddings(fake.db).removeBusiness("biz-1");

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "DELETE FROM support_catalog_embeddings WHERE business_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["biz-1"]);
  });
});
