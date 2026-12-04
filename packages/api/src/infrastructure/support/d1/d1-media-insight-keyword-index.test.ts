import { D1MediaInsightKeywordIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-keyword-index";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

describe("D1MediaInsightKeywordIndex", () => {
  it("rebuilds the FTS row from the persisted insight by media id", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const index = new D1MediaInsightKeywordIndex(fake.db);

    await index.sync("med-1");

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toMatch(/^INSERT OR REPLACE INTO media_insights_fts/);
    expect(sql).toMatch(
      /SELECT rowid, media_id, document, ocr_text, caption FROM media_insights WHERE media_id = \?/,
    );
    expect(fake.statements[0]?.params).toEqual(["med-1"]);
  });

  it("removes every FTS row for a media id", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const index = new D1MediaInsightKeywordIndex(fake.db);

    await index.remove("med-1");

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "DELETE FROM media_insights_fts WHERE media_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["med-1"]);
  });

  it("searches FTS5 with the escaped expression and a bounded limit", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ media_id: "med-1" }, { media_id: "med-2" }],
    }));

    const index = new D1MediaInsightKeywordIndex(fake.db);

    const matches = await index.search({ text: 'Tacos "al" pastor*', limit: 500 });

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toBe(
      "SELECT DISTINCT media_id FROM media_insights_fts WHERE media_insights_fts MATCH ? LIMIT ?",
    );
    expect(fake.statements[0]?.params).toEqual(['"tacos" OR "al" OR "pastor"', 100]);
    expect(matches).toEqual([{ mediaId: "med-1" }, { mediaId: "med-2" }]);
  });

  it("passes a valid limit through", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const index = new D1MediaInsightKeywordIndex(fake.db);

    await index.search({ text: "tacos", limit: 7 });

    expect(fake.statements[0]?.params).toEqual(['"tacos"', 7]);
  });

  it("does not query FTS5 when the input has no searchable token", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ media_id: "unexpected" }] }));
    const index = new D1MediaInsightKeywordIndex(fake.db);

    expect(await index.search({ text: '  "*" -- ' })).toEqual([]);
    expect(fake.statements).toEqual([]);
  });

  it("rejects a malformed FTS result instead of returning an empty id", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ media_id: null }] }));
    const index = new D1MediaInsightKeywordIndex(fake.db);

    await expect(index.search({ text: "tacos" })).rejects.toBeInstanceOf(DataIntegrityError);
  });
});
