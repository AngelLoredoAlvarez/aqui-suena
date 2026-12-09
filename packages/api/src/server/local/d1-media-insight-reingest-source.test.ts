import { DatabaseSync } from "node:sqlite";
import { D1MediaInsightReingestSource } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-reingest-source";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { afterEach, describe, expect, it } from "vitest";

const databases: DatabaseSync[] = [];

function database(): DatabaseSync {
  const db = new DatabaseSync(":memory:");

  applyLocalMigrations(db);
  databases.push(db);

  return db;
}

function seed(db: DatabaseSync): void {
  db.prepare("INSERT INTO accounts (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)").run(
    "acc-1",
    "owner@example.com",
    0,
    0,
  );

  const insertBusiness = db.prepare(
    `INSERT INTO businesses
      (id, account_id, name, category, phone, email, address, timezone, delivery,
       hidden_at, retained_until, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  insertBusiness.run(
    "biz-visible",
    "acc-1",
    "Visible",
    "food",
    null,
    null,
    null,
    "America/Mexico_City",
    1,
    null,
    null,
    0,
    0,
  );

  insertBusiness.run(
    "biz-hidden",
    "acc-1",
    "Hidden",
    "food",
    null,
    null,
    null,
    "America/Mexico_City",
    1,
    1,
    null,
    0,
    0,
  );

  const insertMedia = db.prepare(
    `INSERT INTO media (id, owner_id, business_id, kind, r2_key, mime, size, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const insertInsight = db.prepare(
    `INSERT INTO media_insights
      (id, media_id, business_id, kind, visibility, document, content_hash, status, attempts,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  function insight(
    mediaId: string,
    businessId: string,
    visibility: string,
    updatedAt: number,
  ): void {
    insertMedia.run(
      mediaId,
      "acc-1",
      businessId,
      "flyer",
      `media/${mediaId}.jpg`,
      "image/jpeg",
      100,
      updatedAt,
    );

    insertInsight.run(
      `insight-${mediaId}`,
      mediaId,
      businessId,
      "flyer",
      visibility,
      "document",
      "hash",
      "ready",
      0,
      updatedAt,
      updatedAt,
    );
  }

  insight("med-late", "biz-visible", "public", 200);
  insight("med-early", "biz-visible", "public", 100);
  insight("med-tie", "biz-visible", "public", 100);
  insight("med-private", "biz-visible", "private", 50);
  insight("med-hidden", "biz-hidden", "public", 25);
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("D1MediaInsightReingestSource", () => {
  it("lists public insights for visible businesses ordered by updated_at then media id", async () => {
    const db = database();

    seed(db);

    const source = new D1MediaInsightReingestSource(createNodeSqliteD1(db));

    expect(await source.listPublic(10)).toEqual(["med-early", "med-tie", "med-late"]);
    expect(await source.countPublic()).toBe(3);
  });

  it("honors the limit while counting the full source", async () => {
    const db = database();

    seed(db);

    const source = new D1MediaInsightReingestSource(createNodeSqliteD1(db));

    expect(await source.listPublic(2)).toEqual(["med-early", "med-tie"]);
    expect(await source.countPublic()).toBe(3);
  });

  it("returns an empty source when no public insight is visible", async () => {
    const db = database();

    seed(db);

    db.prepare(
      "UPDATE media_insights SET visibility = 'private' WHERE visibility = 'public'",
    ).run();

    const source = new D1MediaInsightReingestSource(createNodeSqliteD1(db));

    expect(await source.listPublic(10)).toEqual([]);
    expect(await source.countPublic()).toBe(0);
  });
});
