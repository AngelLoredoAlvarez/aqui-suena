import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

const TARGET_PREFIX = "0028_";

function targetMigration() {
  const file = migrationFiles().find((name) => name.startsWith(TARGET_PREFIX));

  if (file === undefined) {
    throw new Error(`missing ${TARGET_PREFIX}* migration for the business cover index`);
  }

  return file;
}

function seed(database) {
  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1, 1);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES
      ('biz-1', 'acc-1', 'One', 'food', 'America/Mexico_City', 1, 1),
      ('biz-2', 'acc-1', 'Two', 'food', 'America/Mexico_City', 1, 1);
    INSERT INTO media (id, owner_id, business_id, kind, r2_key, mime, size, created_at)
    VALUES
      ('med-cover-1', 'acc-1', 'biz-1', 'cover', 'media/v1/acc-1/businesses/biz-1/cover/one.jpg', 'image/jpeg', 1, 1),
      ('med-cover-2', 'acc-1', 'biz-1', 'cover', 'media/v1/acc-1/businesses/biz-1/cover/two.jpg', 'image/jpeg', 1, 1),
      ('med-cover-3', 'acc-1', 'biz-2', 'cover', 'media/v1/acc-1/businesses/biz-2/cover/three.jpg', 'image/jpeg', 1, 1);
  `);
}

describe("migration 0028", () => {
  it("allows one cover per business while keeping other photo kinds repeatable", () => {
    const database = new DatabaseSync(":memory:");

    database.exec("PRAGMA foreign_keys = ON");
    apply(database, migrationFiles());
    seed(database);

    database
      .prepare(
        "INSERT INTO photos (id, business_id, kind, media_id, url, created_at) VALUES ('cover-1', 'biz-1', 'cover', 'med-cover-1', NULL, 1)",
      )
      .run();

    database
      .prepare(
        "INSERT INTO photos (id, business_id, kind, media_id, url, created_at) VALUES ('cover-2', 'biz-2', 'cover', 'med-cover-3', NULL, 1)",
      )
      .run();

    database
      .prepare(
        "INSERT INTO photos (id, business_id, kind, url, created_at) VALUES ('logo-1', 'biz-1', 'logo', 'https://example.test/one.png', 2)",
      )
      .run();

    database
      .prepare(
        "INSERT INTO photos (id, business_id, kind, url, created_at) VALUES ('logo-2', 'biz-1', 'logo', 'https://example.test/two.png', 3)",
      )
      .run();

    expect(() =>
      database
        .prepare(
          "INSERT INTO photos (id, business_id, kind, media_id, url, created_at) VALUES ('cover-dup', 'biz-1', 'cover', 'med-cover-2', NULL, 4)",
        )
        .run(),
    ).toThrow(/UNIQUE constraint failed/);

    database.exec("DELETE FROM photos WHERE id = 'cover-1'");

    database
      .prepare(
        "INSERT INTO photos (id, business_id, kind, media_id, url, created_at) VALUES ('cover-replacement', 'biz-1', 'cover', 'med-cover-2', NULL, 5)",
      )
      .run();

    expect(
      database.prepare("SELECT COUNT(*) AS count FROM photos WHERE kind = 'cover'").get()?.count,
    ).toBe(2);
    expect(database.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  it("creates the named partial unique index", () => {
    const database = new DatabaseSync(":memory:");

    apply(
      database,
      migrationFiles().filter((file) => file < targetMigration()),
    );

    apply(database, [targetMigration()]);

    const index = database
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'index' AND name = 'photos_business_cover_unique'",
      )
      .get();

    expect(index?.sql).toContain("UNIQUE INDEX");
    expect(index?.sql).toContain("WHERE");
  });
});
