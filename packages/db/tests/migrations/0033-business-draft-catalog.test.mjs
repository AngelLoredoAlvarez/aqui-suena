import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

const TARGET_PREFIX = "0033_";

function targetMigration() {
  const file = migrationFiles().find((name) => name.startsWith(TARGET_PREFIX));

  if (file === undefined) {
    throw new Error(`missing ${TARGET_PREFIX}* migration for business draft catalog`);
  }

  return file;
}

describe("migration 0033", () => {
  it("adds the nullable catalog column", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = new Map(
      database
        .prepare("PRAGMA table_info(business_drafts)")
        .all()
        .map((column) => [column.name, column]),
    );

    expect(columns.has("catalog")).toBe(true);
    expect(columns.get("catalog")?.notnull).toBe(0);
  });

  it("keeps pre-existing draft rows with no catalog data", () => {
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
      database.prepare("SELECT catalog FROM business_drafts WHERE account_id = 'acc-1'").get(),
    ).toEqual({ catalog: null });
  });
});
