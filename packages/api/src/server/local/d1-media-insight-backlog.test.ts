import { DatabaseSync } from "node:sqlite";
import { D1MediaInsightBacklog } from "@aqui-suena/api/infrastructure/support/d1/d1-media-insight-backlog";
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

  insertMedia.run(
    "med-flyer",
    "acc-1",
    "biz-visible",
    "flyer",
    "media/flyer.jpg",
    "image/jpeg",
    100,
    1,
  );

  insertMedia.run(
    "med-photo",
    "acc-1",
    "biz-visible",
    "product-photo",
    "media/photo.jpg",
    "image/jpeg",
    100,
    2,
  );

  insertMedia.run(
    "med-hidden",
    "acc-1",
    "biz-hidden",
    "flyer",
    "media/hidden.jpg",
    "image/jpeg",
    100,
    3,
  );

  insertMedia.run(
    "med-avatar",
    "acc-1",
    "biz-visible",
    "avatar",
    "media/avatar.jpg",
    "image/jpeg",
    100,
    4,
  );

  insertMedia.run(
    "med-with-insight",
    "acc-1",
    "biz-visible",
    "flyer",
    "media/with-insight.jpg",
    "image/jpeg",
    100,
    5,
  );

  db.prepare(
    `INSERT INTO media_insights
      (id, media_id, business_id, kind, visibility, document, content_hash, status, attempts,
       created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    "insight-1",
    "med-with-insight",
    "biz-visible",
    "flyer",
    "public",
    "document",
    "hash",
    "ready",
    0,
    0,
    0,
  );
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("D1MediaInsightBacklog", () => {
  it("lists only eligible media without an insight row", async () => {
    const db = database();

    seed(db);

    const backlog = new D1MediaInsightBacklog(createNodeSqliteD1(db));

    const candidates = await backlog.listMissing(10);

    expect(candidates).toEqual([
      { mediaId: "med-flyer", businessId: "biz-visible", accountId: "acc-1" },
      { mediaId: "med-photo", businessId: "biz-visible", accountId: "acc-1" },
    ]);
    expect(await backlog.countMissing()).toBe(2);
  });

  it("honors the limit while counting the full backlog", async () => {
    const db = database();

    seed(db);

    const backlog = new D1MediaInsightBacklog(createNodeSqliteD1(db));

    expect(await backlog.listMissing(1)).toEqual([
      { mediaId: "med-flyer", businessId: "biz-visible", accountId: "acc-1" },
    ]);
    expect(await backlog.countMissing()).toBe(2);
  });

  it("returns an empty backlog when every eligible media has an insight", async () => {
    const db = database();

    seed(db);

    db.prepare("DELETE FROM media_insights").run();

    db.prepare("DELETE FROM media WHERE id = 'med-with-insight'").run();

    db.prepare(
      `INSERT INTO media_insights
        (id, media_id, business_id, kind, visibility, document, content_hash, status, attempts,
         created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "insight-flyer",
      "med-flyer",
      "biz-visible",
      "flyer",
      "public",
      "document",
      "hash",
      "ready",
      0,
      0,
      0,
    );

    db.prepare(
      `INSERT INTO media_insights
        (id, media_id, business_id, kind, visibility, document, content_hash, status, attempts,
         created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      "insight-photo",
      "med-photo",
      "biz-visible",
      "product",
      "public",
      "document",
      "hash",
      "ready",
      0,
      0,
      0,
    );

    const backlog = new D1MediaInsightBacklog(createNodeSqliteD1(db));

    expect(await backlog.listMissing(10)).toEqual([]);
    expect(await backlog.countMissing()).toBe(0);
  });
});
