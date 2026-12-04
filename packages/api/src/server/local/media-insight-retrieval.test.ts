import type { DatabaseSync } from "node:sqlite";
import { DatabaseSync as Sqlite } from "node:sqlite";
import { IndexedMediaInsightsRepository } from "@aqui-suena/api/domain/support/media/indexed-media-insights-repository";
import type { SaveMediaInsightInput } from "@aqui-suena/api/domain/support/media/media-insight";
import { RetrieveMediaInsights } from "@aqui-suena/api/domain/support/media/use-cases/retrieve-media-insights";
import { D1MediaInsightCandidates } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-candidates";
import { D1MediaInsightKeywordIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-keyword-index";
import { D1MediaInsightsRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insights-repository";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

const DIMENSIONS = 768;

function vector(index: number): number[] {
  return Array.from({ length: DIMENSIONS }, (_, position) => (position === index ? 1 : 0));
}

class FakeEmbeddingModel {
  async embedQuery(text: string): Promise<number[]> {
    if (text.includes("cenar")) return vector(0);
    if (text.includes("fuga")) return vector(1);

    return vector(2);
  }
}

type Fixture = {
  readonly database: DatabaseSync;
  readonly insights: IndexedMediaInsightsRepository;
  readonly candidates: D1MediaInsightCandidates;
  readonly keywordIndex: D1MediaInsightKeywordIndex;
  readonly retriever: RetrieveMediaInsights;
};

function insight(overrides: Partial<SaveMediaInsightInput>): SaveMediaInsightInput {
  return {
    mediaId: "med-1",
    businessId: "biz-food",
    photoId: null,
    flyerId: null,
    kind: "flyer",
    visibility: "public",
    ocrText: null,
    caption: null,
    document: "",
    embedding: null,
    embeddingModel: null,
    contentHash: "hash",
    status: "ready",
    error: null,
    attempts: 0,
    ...overrides,
  };
}

async function fixture(): Promise<Fixture> {
  const database = new Sqlite(":memory:");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1, 1);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES ('biz-food', 'acc-1', 'Taqueria Casa Rosa', 'food', 'America/Mexico_City', 1, 1),
           ('biz-trades', 'acc-1', 'Plomeria Ruiz', 'trades', 'America/Mexico_City', 1, 1),
           ('biz-hidden', 'acc-1', 'Taqueria Oculta', 'food', 'America/Mexico_City', 1, 1);
    INSERT INTO media (id, owner_id, kind, r2_key, mime, size, created_at)
    VALUES ('med-1', 'acc-1', 'flyer', 'media/1.png', 'image/png', 10, 1),
           ('med-2', 'acc-1', 'product-photo', 'media/2.png', 'image/png', 10, 1),
           ('med-3', 'acc-1', 'flyer', 'media/3.png', 'image/png', 10, 1),
           ('med-4', 'acc-1', 'flyer', 'media/4.png', 'image/png', 10, 1),
           ('med-5', 'acc-1', 'flyer', 'media/5.png', 'image/png', 10, 1);
  `);

  const d1 = createNodeSqliteD1(database);
  const keywordIndex = new D1MediaInsightKeywordIndex(d1);

  const insights = new IndexedMediaInsightsRepository(
    new D1MediaInsightsRepository(d1),
    keywordIndex,
  );

  await insights.save(
    insight({
      mediaId: "med-1",
      businessId: "biz-food",
      document: "Taqueria Casa Rosa | flyer | tacos al pastor",
      ocrText: "2x1 los viernes",
      embedding: vector(0),
      embeddingModel: "@test/embedding",
      contentHash: "hash-1",
    }),
  );

  await insights.save(
    insight({
      mediaId: "med-2",
      businessId: "biz-trades",
      kind: "work",
      document: "Plomeria Ruiz | work | reparacion de tuberia",
      embedding: vector(1),
      embeddingModel: "@test/embedding",
      contentHash: "hash-2",
    }),
  );

  await insights.save(
    insight({
      mediaId: "med-3",
      businessId: "biz-hidden",
      document: "Taqueria Oculta | flyer | tacos al pastor",
      embedding: vector(0),
      embeddingModel: "@test/embedding",
      contentHash: "hash-3",
    }),
  );

  await insights.save(
    insight({
      mediaId: "med-4",
      businessId: "biz-food",
      visibility: "private",
      document: "Taqueria Casa Rosa | flyer | tacos privados",
      embedding: vector(0),
      embeddingModel: "@test/embedding",
      contentHash: "hash-4",
    }),
  );

  await insights.save(
    insight({
      mediaId: "med-5",
      businessId: "biz-food",
      status: "failed",
      document: "Taqueria Casa Rosa | flyer | fallido",
      contentHash: "hash-5",
      error: "boom",
    }),
  );

  database.exec("UPDATE businesses SET hidden_at = 1 WHERE id = 'biz-hidden'");

  const candidates = new D1MediaInsightCandidates(d1);

  const retriever = new RetrieveMediaInsights({
    candidates,
    keywordIndex,
    embedding: new FakeEmbeddingModel(),
  });

  return { database, insights, candidates, keywordIndex, retriever };
}

function mediaIds(rows: readonly { mediaId: string }[]): string[] {
  return rows.map((row) => row.mediaId).sort();
}

describe("media insight retrieval over SQLite", () => {
  it("lists only public ready media from visible businesses", async () => {
    const { candidates } = await fixture();

    const rows = await candidates.list({ limit: 200 });

    expect(mediaIds(rows)).toEqual(["med-1", "med-2"]);
  });

  it("narrows the candidates by category, kind and business", async () => {
    const { candidates } = await fixture();

    expect(mediaIds(await candidates.list({ category: "food", limit: 10 }))).toEqual(["med-1"]);
    expect(mediaIds(await candidates.list({ category: "trades", limit: 10 }))).toEqual(["med-2"]);
    expect(mediaIds(await candidates.list({ kind: "work", limit: 10 }))).toEqual(["med-2"]);
    expect(mediaIds(await candidates.list({ businessId: "biz-food", limit: 10 }))).toEqual([
      "med-1",
    ]);
  });

  it("finds a flyer term through FTS5 while excluding hidden businesses", async () => {
    const { retriever, keywordIndex } = await fixture();

    expect(
      (await keywordIndex.search({ text: "pastor" })).map((match) => match.mediaId).sort(),
    ).toEqual(["med-1", "med-3"]);

    const matches = await retriever.retrieve({ text: "pastor" });

    expect(matches.map((match) => match.mediaId)).toEqual(["med-1"]);
  });

  it("finds related media through cosine without the exact words", async () => {
    const { retriever } = await fixture();

    expect(
      (await retriever.retrieve({ text: "algo para cenar" })).map((match) => match.mediaId),
    ).toEqual(["med-1"]);
    expect(
      (await retriever.retrieve({ text: "reparar una fuga" })).map((match) => match.mediaId),
    ).toEqual(["med-2"]);
  });

  it("applies category filters to keyword and semantic candidates", async () => {
    const { retriever } = await fixture();

    expect(await retriever.retrieve({ text: "pastor", category: "trades" })).toEqual([]);
    expect(
      (await retriever.retrieve({ text: "algo para cenar", category: "food" })).map(
        (match) => match.mediaId,
      ),
    ).toEqual(["med-1"]);
  });

  it("never indexes or returns private and failed insights", async () => {
    const { retriever, keywordIndex } = await fixture();

    expect(await keywordIndex.search({ text: "privados" })).toEqual([]);
    expect(await keywordIndex.search({ text: "fallido" })).toEqual([]);
    expect(await retriever.retrieve({ text: "privados" })).toEqual([]);
    expect(await retriever.retrieve({ text: "fallido" })).toEqual([]);
  });

  it("drops matches below the score threshold", async () => {
    const { retriever } = await fixture();

    expect(await retriever.retrieve({ text: "zzzz" })).toEqual([]);
  });

  it("stops returning a media after its insight is deleted", async () => {
    const { insights, candidates, retriever } = await fixture();

    expect(await insights.deleteByMediaId("med-1")).toBe(true);
    expect(mediaIds(await candidates.list({ limit: 200 }))).toEqual(["med-2"]);
    expect(await retriever.retrieve({ text: "pastor" })).toEqual([]);
  });
});
