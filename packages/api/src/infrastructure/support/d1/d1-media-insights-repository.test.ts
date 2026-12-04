import type { SaveMediaInsightInput } from "@aqui-suena/api/domain/support/media/media-insight";
import { encodeMediaEmbedding } from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { D1MediaInsightsRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insights-repository";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const embedding = Array.from(
  new Uint8Array(encodeMediaEmbedding(Array.from({ length: 768 }, () => 0.25))),
);

const sampleRow = {
  id: "ins-1",
  media_id: "med-1",
  business_id: "biz-1",
  photo_id: "pho-1",
  flyer_id: null,
  kind: "work",
  visibility: "public",
  ocr_text: null,
  caption: "Trabajo de plomería",
  document: "Casa Rosa | plomería | fuga de agua",
  embedding,
  embedding_model: "@cf/google/embeddinggemma-2",
  content_hash: "hash-1",
  status: "ready",
  error: null,
  attempts: 0,
  created_at: 1700000000,
  updated_at: 1700000100,
};

function input(overrides: Partial<SaveMediaInsightInput> = {}): SaveMediaInsightInput {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: "pho-1",
    flyerId: null,
    kind: "work",
    visibility: "public",
    ocrText: null,
    caption: "Trabajo de plomería",
    document: "Casa Rosa | plomería | fuga de agua",
    embedding: Array.from({ length: 768 }, () => 0.25),
    embeddingModel: "@cf/google/embeddinggemma-2",
    contentHash: "hash-1",
    status: "ready",
    error: null,
    attempts: 0,
    ...overrides,
  };
}

describe("D1MediaInsightsRepository", () => {
  it("maps a stored row into a media insight", async () => {
    const fake = new FakeD1Database(() => ({ first: sampleRow }));
    const repository = new D1MediaInsightsRepository(fake.db);

    const insight = await repository.findByMediaId("med-1");

    expect(insight?.id).toBe("ins-1");
    expect(insight?.mediaId).toBe("med-1");
    expect(insight?.businessId).toBe("biz-1");
    expect(insight?.photoId).toBe("pho-1");
    expect(insight?.flyerId).toBeNull();
    expect(insight?.kind).toBe("work");
    expect(insight?.visibility).toBe("public");
    expect(insight?.caption).toBe("Trabajo de plomería");
    expect(insight?.embedding).toHaveLength(768);
    expect(insight?.status).toBe("ready");
    expect(insight?.createdAt.getTime()).toBe(1700000000 * 1000);
    expect(insight?.updatedAt.getTime()).toBe(1700000100 * 1000);
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(/WHERE media_id = \?/);
    expect(fake.statements[0]?.params).toEqual(["med-1"]);
  });

  it("returns null when the media has no insight", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1MediaInsightsRepository(fake.db);

    expect(await repository.findByMediaId("missing")).toBeNull();
  });

  it("upserts one row per media and returns the persisted row", async () => {
    const fake = new FakeD1Database(() => ({ first: sampleRow }));
    const repository = new D1MediaInsightsRepository(fake.db);

    const insight = await repository.save(input());

    const sql = normalizeSql(fake.statements[0]?.sql);
    const [, updateClause = ""] = sql.split("DO UPDATE SET");

    expect(sql).toMatch(/INSERT INTO media_insights/);
    expect(sql).toMatch(/ON CONFLICT\(media_id\) DO UPDATE SET/);
    expect(sql).toMatch(/RETURNING \*/);
    expect(updateClause).not.toMatch(/created_at/);
    expect(fake.statements[0]?.params[1]).toBe("med-1");
    const embeddingParam = fake.statements[0]?.params[10];

    expect(embeddingParam).toBeInstanceOf(ArrayBuffer);
    expect((embeddingParam as ArrayBuffer).byteLength).toBe(3072);
    expect(typeof fake.statements[0]?.params[16]).toBe("number");
    expect(typeof fake.statements[0]?.params[17]).toBe("number");
    expect(insight.id).toBe("ins-1");
  });

  it("fails when the upsert does not return the row", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1MediaInsightsRepository(fake.db);

    await expect(repository.save(input())).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("updates only the caption and returns the mapped row", async () => {
    const fake = new FakeD1Database(() => ({
      first: { ...sampleRow, caption: "Un plomero reparando una fuga" },
    }));

    const repository = new D1MediaInsightsRepository(fake.db);

    const insight = await repository.updateCaption("med-1", "Un plomero reparando una fuga");

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "UPDATE media_insights SET caption = ?, updated_at = ? WHERE media_id = ? RETURNING *",
    );
    expect(fake.statements[0]?.params[0]).toBe("Un plomero reparando una fuga");
    expect(typeof fake.statements[0]?.params[1]).toBe("number");
    expect(fake.statements[0]?.params[2]).toBe("med-1");
    expect(insight?.caption).toBe("Un plomero reparando una fuga");
    expect(insight?.embedding).toHaveLength(768);
  });

  it("returns null when the caption target does not exist", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1MediaInsightsRepository(fake.db);

    expect(await repository.updateCaption("missing", "caption")).toBeNull();
  });

  it("rejects an unknown persisted kind instead of casting it", async () => {
    const fake = new FakeD1Database(() => ({ first: { ...sampleRow, kind: "logo" } }));
    const repository = new D1MediaInsightsRepository(fake.db);

    await expect(repository.findByMediaId("med-1")).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("deletes an insight by media and reports whether a row changed", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1MediaInsightsRepository(fake.db);

    expect(await repository.deleteByMediaId("med-1")).toBe(true);
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(/DELETE FROM media_insights/);
    expect(fake.statements[0]?.params).toEqual(["med-1"]);

    const missing = new FakeD1Database(() => ({ run: { success: true, changes: 0 } }));
    expect(await new D1MediaInsightsRepository(missing.db).deleteByMediaId("missing")).toBe(false);
  });

  it("lists failed insights below the retry limit for the cron sweep", async () => {
    const failedRow = { ...sampleRow, status: "failed", attempts: 1 };
    const fake = new FakeD1Database(() => ({ all: [failedRow] }));
    const repository = new D1MediaInsightsRepository(fake.db);

    const rows = await repository.listRetryable(5);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.status).toBe("failed");
    expect(sql).toMatch(/WHERE status = 'failed' AND attempts < 4/);
    expect(sql).toMatch(/ORDER BY updated_at, id LIMIT \?/);
    expect(fake.statements[0]?.params).toEqual([5]);
  });

  it("deletes exhausted failed rows in bounded batches", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 2 } }));
    const repository = new D1MediaInsightsRepository(fake.db);

    expect(await repository.deleteExhausted(10)).toBe(2);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toMatch(/DELETE FROM media_insights/);
    expect(sql).toMatch(/attempts >= 4/);
    expect(sql).toMatch(/LIMIT \?/);
    expect(fake.statements[0]?.params).toEqual([10]);
  });
});
