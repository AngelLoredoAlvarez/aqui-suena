import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

function columns(database, table) {
  return new Map(
    database
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map((column) => [column.name, column]),
  );
}

function indexColumns(database, index) {
  return database
    .prepare(`PRAGMA index_info(${index})`)
    .all()
    .map((column) => column.name);
}

function parents(database) {
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1, 1);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES ('biz-1', 'acc-1', 'Taqueria Casa Rosa', 'food', 'America/Mexico_City', 1, 1);
  `);
}

describe("migration 0020", () => {
  it("adds a daily per-business assistant counter keyed by kind and channel", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const table = columns(database, "assistant_stats");

    expect(table.get("day")?.pk).toBe(1);
    expect(table.get("business_id")?.pk).toBe(2);
    expect(table.get("kind")?.pk).toBe(3);
    expect(table.get("channel")?.pk).toBe(4);
    expect(table.get("count")?.dflt_value).toBe("0");
    expect(table.get("count")?.notnull).toBe(1);
    expect(table.get("updated_at")?.notnull).toBe(1);
  });

  it("indexes the owner report by business and day", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const index = database
      .prepare("PRAGMA index_list(assistant_stats)")
      .all()
      .find((entry) => entry.name === "assistant_stats_business_day_idx");

    expect(index).toBeDefined();
    expect(indexColumns(database, index.name)).toEqual(["business_id", "day"]);
  });

  it("upserts one counter per day, business, kind and channel", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());
    parents(database);

    database.exec(`
      INSERT INTO assistant_stats (day, business_id, kind, channel, count, updated_at)
      VALUES ('2026-12-03', 'biz-1', 'impression', 'highlighted', 1, 1)
      ON CONFLICT(day, business_id, kind, channel)
      DO UPDATE SET count = count + 1, updated_at = 2;
      INSERT INTO assistant_stats (day, business_id, kind, channel, count, updated_at)
      VALUES ('2026-12-03', 'biz-1', 'impression', 'highlighted', 1, 2)
      ON CONFLICT(day, business_id, kind, channel)
      DO UPDATE SET count = count + 1, updated_at = 2;
    `);

    expect(
      database.prepare("SELECT count FROM assistant_stats WHERE business_id = 'biz-1'").get().count,
    ).toBe(2);
  });

  it("removes the counters when the business is deleted", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());
    parents(database);
    database.exec(`
      INSERT INTO assistant_stats (day, business_id, kind, channel, count, updated_at)
      VALUES ('2026-12-03', 'biz-1', 'citation', 'organic', 1, 1);
      DELETE FROM businesses WHERE id = 'biz-1';
    `);

    expect(database.prepare("SELECT COUNT(*) AS total FROM assistant_stats").get().total).toBe(0);
  });
});
