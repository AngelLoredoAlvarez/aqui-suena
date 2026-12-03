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

function indexes(database, table) {
  return database.prepare(`PRAGMA index_list(${table})`).all();
}

function indexColumns(database, index) {
  return database
    .prepare(`PRAGMA index_info(${index})`)
    .all()
    .map((column) => column.name);
}

function columnNames(database, table) {
  return database
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .map((column) => column.name);
}

function foreignKey(database, table, from) {
  return database
    .prepare(`PRAGMA foreign_key_list(${table})`)
    .all()
    .find((key) => key.from === from);
}

function seeded(database, values = {}) {
  const row = {
    mediaId: "med-1",
    businessId: "biz-1",
    photoId: "pho-1",
    flyerId: "fly-1",
    ...values,
  };

  database.exec(`
    INSERT INTO media_insights (id, media_id, business_id, photo_id, flyer_id, kind, visibility, ocr_text, document, content_hash, status, created_at, updated_at)
    VALUES ('ins-1', '${row.mediaId}', '${row.businessId}', ${row.photoId === null ? "NULL" : `'${row.photoId}'`}, ${row.flyerId === null ? "NULL" : `'${row.flyerId}'`}, 'flyer', 'public', 'tacos', 'tacos al pastor', 'hash-1', 'ready', 1, 1);
  `);

  return database;
}

function parents(database) {
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1, 1);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES ('biz-1', 'acc-1', 'Taqueria Casa Rosa', 'food', 'America/Mexico_City', 1, 1);
    INSERT INTO media (id, owner_id, kind, r2_key, mime, size, created_at)
    VALUES ('med-1', 'acc-1', 'flyer', 'media/1.png', 'image/png', 10, 1);
    INSERT INTO photos (id, business_id, kind, media_id, created_at)
    VALUES ('pho-1', 'biz-1', 'work', 'med-1', 1);
    INSERT INTO flyers (id, business_id, media_id, replaced_at, created_at, updated_at)
    VALUES ('fly-1', 'biz-1', 'med-1', 1, 1, 1);
  `);
}

describe("migration 0018", () => {
  it("adds media_insights with the ingestion columns", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const table = columns(database, "media_insights");

    expect(table.has("id")).toBe(true);
    expect(table.get("id")?.pk).toBe(1);
    for (const name of [
      "media_id",
      "business_id",
      "kind",
      "visibility",
      "document",
      "content_hash",
    ]) {
      expect(table.get(name)?.notnull).toBe(1);
    }
    expect(table.get("visibility")?.dflt_value).toContain("private");
    expect(table.get("status")?.dflt_value).toContain("pending");
    expect(table.get("attempts")?.dflt_value).toBe("0");
    expect(table.get("document")?.dflt_value).toContain("''");
    for (const name of ["photo_id", "flyer_id", "ocr_text", "caption", "embedding", "error"]) {
      expect(table.get(name)?.notnull).toBe(0);
    }
  });

  it("cascades media_insights from media, business, photo and flyer deletes", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    for (const [from, target] of [
      ["media_id", "media"],
      ["business_id", "businesses"],
      ["photo_id", "photos"],
      ["flyer_id", "flyers"],
    ]) {
      const key = foreignKey(database, "media_insights", from);

      expect(key?.table).toBe(target);
      expect(key?.on_delete).toBe("CASCADE");
    }
  });

  it("keeps one insight per media and indexes the retrieval filters", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const tableIndexes = indexes(database, "media_insights");
    const uniqueMedia = tableIndexes.find((index) => index.unique === 1);
    const businessKindStatus = tableIndexes.find(
      (index) => indexColumns(database, index.name).join(",") === "business_id,kind,status",
    );
    const status = tableIndexes.find(
      (index) => indexColumns(database, index.name).join(",") === "status",
    );

    expect(indexColumns(database, uniqueMedia?.name)).toEqual(["media_id"]);
    expect(businessKindStatus).toBeDefined();
    expect(status).toBeDefined();
  });

  it("adds a keyword index over the canonical document, ocr and caption", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    expect(columnNames(database, "media_insights_fts")).toEqual([
      "media_id",
      "document",
      "ocr_text",
      "caption",
    ]);

    database.exec(`
      INSERT INTO media_insights_fts (media_id, document, ocr_text, caption)
      VALUES ('needle', 'tacos al pastor', NULL, NULL);
    `);

    expect(
      database
        .prepare("SELECT media_id FROM media_insights_fts WHERE media_insights_fts MATCH 'pastor'")
        .all(),
    ).toEqual([{ media_id: "needle" }]);
    expect(
      database
        .prepare("SELECT media_id FROM media_insights_fts WHERE media_insights_fts MATCH 'needle'")
        .all(),
    ).toEqual([]);
  });

  it("keeps the keyword index application-managed without FTS triggers", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const triggers = database
      .prepare(
        `SELECT name FROM sqlite_master
        WHERE type = 'trigger' AND sql LIKE '%media_insights%'`,
      )
      .all();

    expect(triggers).toEqual([]);
  });

  it("adds ai_usage keyed by day, scope and kind with numeric counters", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const table = columns(database, "ai_usage");

    expect(table.get("day")?.pk).toBe(1);
    expect(table.get("scope")?.pk).toBe(2);
    expect(table.get("kind")?.pk).toBe(3);
    expect(table.get("count")?.dflt_value).toBe("0");
    expect(table.get("neuron_estimate")?.dflt_value).toBe("0");

    database.exec(`
      INSERT INTO ai_usage (day, scope, kind) VALUES ('2026-12-02', 'global', 'chat');
      INSERT INTO ai_usage (day, scope, kind) VALUES ('2026-12-02', 'ip:abc', 'ocr');
    `);

    expect(() =>
      database.exec(
        "INSERT INTO ai_usage (day, scope, kind) VALUES ('2026-12-02', 'global', 'chat')",
      ),
    ).toThrow(/UNIQUE/);
  });

  it("removes an insight when its media is deleted", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());
    parents(database);
    seeded(database);

    database.exec("DELETE FROM media WHERE id = 'med-1'");

    expect(database.prepare("SELECT COUNT(*) AS total FROM media_insights").get().total).toBe(0);
    expect(database.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  it("removes an insight when its business is deleted", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());
    parents(database);
    seeded(database);

    database.exec("DELETE FROM businesses WHERE id = 'biz-1'");

    expect(database.prepare("SELECT COUNT(*) AS total FROM media_insights").get().total).toBe(0);
    expect(database.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  it("removes an insight when its photo or flyer is deleted", () => {
    const photoDatabase = new DatabaseSync(":memory:");
    apply(photoDatabase, migrationFiles());
    parents(photoDatabase);
    seeded(photoDatabase);
    photoDatabase.exec("DELETE FROM photos WHERE id = 'pho-1'");
    expect(photoDatabase.prepare("SELECT COUNT(*) AS total FROM media_insights").get().total).toBe(
      0,
    );

    const flyerDatabase = new DatabaseSync(":memory:");
    apply(flyerDatabase, migrationFiles());
    parents(flyerDatabase);
    seeded(flyerDatabase);
    flyerDatabase.exec("DELETE FROM flyers WHERE id = 'fly-1'");
    expect(flyerDatabase.prepare("SELECT COUNT(*) AS total FROM media_insights").get().total).toBe(
      0,
    );
  });
});
