import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

const TARGET_PREFIX = "0032_";

function targetMigration() {
  const file = migrationFiles().find((name) => name.startsWith(TARGET_PREFIX));

  if (file === undefined) {
    throw new Error(`missing ${TARGET_PREFIX}* migration for business draft flyer flag`);
  }

  return file;
}

describe("migration 0032", () => {
  it("adds the flyer ownership flag defaulting to false", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = new Map(
      database
        .prepare("PRAGMA table_info(business_drafts)")
        .all()
        .map((column) => [column.name, column]),
    );

    expect(columns.has("flyer_owns_media")).toBe(true);
    expect(columns.get("flyer_owns_media")?.dflt_value).toBe("false");
    expect(columns.get("flyer_owns_media")?.notnull).toBe(1);
  });

  it("keeps pre-existing draft rows with the flag off", () => {
    const database = new DatabaseSync(":memory:");

    database.exec("PRAGMA foreign_keys = ON");
    apply(
      database,
      migrationFiles().filter((file) => file < targetMigration()),
    );

    database.exec(`
      INSERT INTO accounts (id, email, created_at, updated_at)
      VALUES ('acc-1', 'owner@example.com', 1, 1);
      INSERT INTO business_drafts (account_id, name, phone, updated_at)
      VALUES ('acc-1', 'Casa Rosa', '4871078749', 1);
    `);

    apply(database, [targetMigration()]);

    expect(
      database
        .prepare("SELECT flyer_owns_media FROM business_drafts WHERE account_id = 'acc-1'")
        .get(),
    ).toEqual({ flyer_owns_media: 0 });
  });
});
