import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

const TARGET_PREFIX = "0017_";

function targetMigration() {
  const file = migrationFiles().find((name) => name.startsWith(TARGET_PREFIX));

  if (file === undefined) {
    throw new Error(`missing ${TARGET_PREFIX}* migration for the business classification`);
  }

  return file;
}

function businessColumns(database) {
  return new Map(
    database
      .prepare("PRAGMA table_info(businesses)")
      .all()
      .map((column) => [column.name, column]),
  );
}

describe("migration 0017", () => {
  it("adds the nullable classification columns", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = businessColumns(database);

    for (const name of ["subcategory", "category_other", "subcategory_other"]) {
      expect(columns.has(name)).toBe(true);
      expect(columns.get(name)?.notnull).toBe(0);
    }
  });

  it("keeps the rows persisted before it and leaves their classification empty", () => {
    const database = new DatabaseSync(":memory:");

    database.exec("PRAGMA foreign_keys = ON");
    apply(
      database,
      migrationFiles().filter((file) => file < targetMigration()),
    );
    database.exec(`
      INSERT INTO accounts (id, email, created_at, updated_at)
      VALUES ('acc-1', 'owner@example.com', 1, 1);
      INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
      VALUES ('biz-1', 'acc-1', 'Desayunos Casa Rosa', 'food', 'America/Mexico_City', 1, 1);
    `);

    apply(database, [targetMigration()]);

    expect(
      database
        .prepare(
          "SELECT category, subcategory, category_other, subcategory_other FROM businesses WHERE id = 'biz-1'",
        )
        .get(),
    ).toEqual({
      category: "food",
      subcategory: null,
      category_other: null,
      subcategory_other: null,
    });
    expect(database.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });
});
