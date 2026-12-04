import type { DatabaseSync } from "node:sqlite";
import { DatabaseSync as Sqlite } from "node:sqlite";
import { IndexedMediaInsightsRepository } from "@aqui-suena/api/domain/support/media/indexed-media-insights-repository";
import type { SaveMediaInsightInput } from "@aqui-suena/api/domain/support/media/media-insight";
import { D1MediaInsightKeywordIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-keyword-index";
import { D1MediaInsightsRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insights-repository";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

type Fixture = {
  readonly database: DatabaseSync;
  readonly insights: IndexedMediaInsightsRepository;
  readonly keywordIndex: D1MediaInsightKeywordIndex;
};

function fixture(): Fixture {
  const database = new Sqlite(":memory:");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1, 1);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES ('biz-1', 'acc-1', 'Taqueria Casa Rosa', 'food', 'America/Mexico_City', 1, 1);
    INSERT INTO media (id, owner_id, kind, r2_key, mime, size, created_at)
    VALUES ('med-1', 'acc-1', 'flyer', 'media/1.png', 'image/png', 10, 1),
           ('med-2', 'acc-1', 'flyer', 'media/2.png', 'image/png', 10, 1);
  `);

  const d1 = createNodeSqliteD1(database);
  const keywordIndex = new D1MediaInsightKeywordIndex(d1);

  const insights = new IndexedMediaInsightsRepository(
    new D1MediaInsightsRepository(d1),
    keywordIndex,
  );

  return { database, insights, keywordIndex };
}

function input(overrides: Partial<SaveMediaInsightInput> = {}): SaveMediaInsightInput {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: null,
    flyerId: null,
    kind: "flyer",
    visibility: "public",
    ocrText: null,
    caption: null,
    document: "Taqueria Casa Rosa | flyer | tacos al pastor",
    embedding: null,
    embeddingModel: null,
    contentHash: "hash-1",
    status: "ready",
    error: null,
    attempts: 0,
    ...overrides,
  };
}

function ftsRows(database: DatabaseSync, mediaId: string): number {
  const row = database
    .prepare("SELECT COUNT(*) AS total FROM media_insights_fts WHERE media_id = ?")
    .get(mediaId) as { total: number };

  return row.total;
}

describe("media insight keyword index over SQLite FTS5", () => {
  it("finds a flyer through its canonical document and OCR text", async () => {
    const { insights, keywordIndex } = fixture();

    await insights.save(input({ ocrText: "2x1 los viernes" }));

    expect(await keywordIndex.search({ text: "pastor" })).toEqual([{ mediaId: "med-1" }]);
    expect(await keywordIndex.search({ text: "viernes" })).toEqual([{ mediaId: "med-1" }]);
    expect(await keywordIndex.search({ text: "hamburguesa" })).toEqual([]);
  });

  it("replaces the indexed document when the insight changes", async () => {
    const { database, insights, keywordIndex } = fixture();

    await insights.save(input());
    await insights.save(input({ document: "Taqueria Casa Rosa | flyer | pizza napolitana" }));

    expect(ftsRows(database, "med-1")).toBe(1);
    expect(await keywordIndex.search({ text: "pastor" })).toEqual([]);
    expect(await keywordIndex.search({ text: "pizza" })).toEqual([{ mediaId: "med-1" }]);
  });

  it("withdraws an insight from search while it is pending or failed", async () => {
    const { database, insights, keywordIndex } = fixture();

    await insights.save(input());
    expect(await keywordIndex.search({ text: "pastor" })).toEqual([{ mediaId: "med-1" }]);

    await insights.save(input({ status: "pending" }));
    expect(ftsRows(database, "med-1")).toBe(0);
    expect(await keywordIndex.search({ text: "pastor" })).toEqual([]);

    await insights.save(input({ status: "failed", error: "embedding failed" }));
    expect(ftsRows(database, "med-1")).toBe(0);
  });

  it("indexes a caption generated after the insight was already ready", async () => {
    const { insights, keywordIndex } = fixture();

    await insights.save(input());
    expect(await keywordIndex.search({ text: "parrilla" })).toEqual([]);

    await insights.updateCaption("med-1", "Un asador con una parrilla de carbón");

    expect(await keywordIndex.search({ text: "parrilla" })).toEqual([{ mediaId: "med-1" }]);
  });

  it("keeps a private ready insight out of the shared index", async () => {
    const { database, insights, keywordIndex } = fixture();

    await insights.save(input({ visibility: "private" }));

    expect(ftsRows(database, "med-1")).toBe(0);
    expect(await keywordIndex.search({ text: "pastor" })).toEqual([]);
  });

  it("deletes the FTS row together with the insight", async () => {
    const { database, insights, keywordIndex } = fixture();

    await insights.save(input());
    await insights.save(input({ mediaId: "med-2", contentHash: "hash-2" }));
    expect(await insights.deleteByMediaId("med-1")).toBe(true);

    expect(ftsRows(database, "med-1")).toBe(0);
    expect(await keywordIndex.search({ text: "pastor" })).toEqual([{ mediaId: "med-2" }]);
  });

  it("treats FTS5 operators in the query as plain terms", async () => {
    const { insights, keywordIndex } = fixture();

    await insights.save(input({ document: "Taqueria Casa Rosa | flyer | tacos 2x1" }));

    expect(await keywordIndex.search({ text: 'tacos "OR" * -promo (2x1)' })).toEqual([
      { mediaId: "med-1" },
    ]);
    expect(await keywordIndex.search({ text: '"' })).toEqual([]);
  });
});
