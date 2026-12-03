import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

function retryIndex(database) {
  const index = database
    .prepare("PRAGMA index_list(media_insights)")
    .all()
    .find((entry) => entry.name === "media_insights_retry_idx");

  if (index === undefined) {
    throw new Error("missing media_insights_retry_idx partial index");
  }

  return index;
}

function indexColumns(database, name) {
  return database
    .prepare(`PRAGMA index_info(${name})`)
    .all()
    .map((column) => column.name);
}

describe("migration 0019", () => {
  it("adds a partial index over the retryable failed rows", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const index = retryIndex(database);
    const { sql } = database
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
      .get(index.name);

    expect(index.partial).toBe(1);
    expect(indexColumns(database, index.name)).toEqual(["updated_at", "id"]);
    expect(sql).toMatch(/WHERE/i);
    expect(sql).toMatch(/status.*failed/i);
    expect(sql).toMatch(/attempts.*< 4/);
  });

  it("drives the retry sweep without sorting the whole failed backlog", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());
    database.exec("PRAGMA foreign_keys = OFF");

    const insert = database.prepare(`
      INSERT INTO media_insights
        (id, media_id, business_id, kind, content_hash, status, attempts, created_at, updated_at)
      VALUES (?, ?, 'biz-1', 'flyer', 'hash', 'failed', ?, ?, ?)
    `);

    database.exec("BEGIN");
    for (let index = 0; index < 500; index += 1) {
      insert.run(`ins-${index}`, `med-${index}`, index % 4, index, index);
    }
    for (let index = 0; index < 100; index += 1) {
      insert.run(`old-${index}`, `old-med-${index}`, 4, index - 1_000, index - 1_000);
    }
    database.exec("COMMIT");
    database.exec("ANALYZE");

    const plan = database
      .prepare(`
        EXPLAIN QUERY PLAN
        SELECT id FROM media_insights
        WHERE status = 'failed' AND attempts < 4
        ORDER BY updated_at, id
        LIMIT 10
      `)
      .all();
    const details = plan.map((step) => step.detail).join(" | ");

    expect(details).toContain("media_insights_retry_idx");
    expect(details).not.toContain("TEMP B-TREE");
  });
});
