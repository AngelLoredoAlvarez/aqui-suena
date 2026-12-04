import { encodeMediaEmbedding } from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { D1MediaInsightCandidates } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-candidates";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const embedding = Array.from(
  new Uint8Array(encodeMediaEmbedding(Array.from({ length: 768 }, () => 0.25))),
);

const sampleRow = {
  media_id: "med-1",
  business_id: "biz-1",
  account_id: "acc-1",
  kind: "flyer",
  category: "food",
  plan_id: "commerce",
  document: "Taqueria Casa Rosa | flyer | tacos al pastor",
  ocr_text: "2x1 los viernes",
  caption: null,
  embedding,
};

describe("D1MediaInsightCandidates", () => {
  it("lists public ready candidates from visible businesses", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    const rows = await candidates.list({ limit: 200 });

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "SELECT i.media_id, i.business_id, b.account_id, i.kind, b.category, a.plan_id, i.document, i.ocr_text, i.caption, i.embedding FROM media_insights i JOIN businesses b ON b.id = i.business_id JOIN accounts a ON a.id = b.account_id WHERE i.status = 'ready' AND i.visibility = 'public' AND i.embedding IS NOT NULL AND b.hidden_at IS NULL ORDER BY i.updated_at DESC, i.media_id LIMIT ?",
    );
    expect(fake.statements[0]?.params).toEqual([200]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.mediaId).toBe("med-1");
    expect(rows[0]?.businessId).toBe("biz-1");
    expect(rows[0]?.accountId).toBe("acc-1");
    expect(rows[0]?.kind).toBe("flyer");
    expect(rows[0]?.category).toBe("food");
    expect(rows[0]?.planId).toBe("commerce");
    expect(rows[0]?.ocrText).toBe("2x1 los viernes");
    expect(rows[0]?.caption).toBeNull();
    expect(rows[0]?.embedding).toHaveLength(768);
  });

  it("narrows the candidates with business, kind and category filters", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    await candidates.list({
      businessId: "biz-1",
      kind: "work",
      category: "trades",
      limit: 50,
    });

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("i.business_id = ? AND i.kind = ? AND b.category = ?");
    expect(fake.statements[0]?.params).toEqual(["biz-1", "work", "trades", 50]);
  });

  it("loads keyword hits by media id with the same visibility filters", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    const rows = await candidates.listByMediaIds({
      businessId: "biz-1",
      mediaIds: ["med-1", "med-2"],
    });

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("i.business_id = ?");
    expect(sql).toContain("i.media_id IN (?, ?)");
    expect(fake.statements[0]?.params).toEqual(["biz-1", "med-1", "med-2"]);
    expect(rows.map((row) => row.mediaId)).toEqual(["med-1"]);
  });

  it("returns no rows for an empty media id list without querying", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    expect(await candidates.listByMediaIds({ mediaIds: [] })).toEqual([]);
    expect(fake.statements).toEqual([]);
  });

  it("rejects an unknown persisted kind instead of casting it", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ ...sampleRow, kind: "logo" }] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    await expect(candidates.list({ limit: 10 })).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("rejects an unknown persisted plan instead of casting it", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ ...sampleRow, plan_id: "premium" }] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    await expect(candidates.list({ limit: 10 })).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("rejects a malformed stored embedding", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ ...sampleRow, embedding: [1, 2, 3] }] }));
    const candidates = new D1MediaInsightCandidates(fake.db);

    await expect(candidates.list({ limit: 10 })).rejects.toBeInstanceOf(DataIntegrityError);
  });
});
