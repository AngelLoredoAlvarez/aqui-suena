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

describe("migration 0023", () => {
  it("stores the normalized vocabulary index per business", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const table = columns(database, "support_vocabulary_terms");

    expect(table.get("business_id")?.pk).toBe(1);
    expect(table.get("term")?.pk).toBe(2);
    expect(table.get("phonetic")?.notnull).toBe(1);
    expect(table.get("phonetic_prefix")?.notnull).toBe(1);
    expect(table.get("phonetic_tail")?.notnull).toBe(1);

    const foreignKeys = database.prepare("PRAGMA foreign_key_list(support_vocabulary_terms)").all();
    const businessKey = foreignKeys.find((entry) => entry.from === "business_id");

    expect(businessKey?.table).toBe("businesses");
    expect(businessKey?.on_delete).toBe("CASCADE");
  });

  it("seeds the dessert category group as data", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const group = database
      .prepare("SELECT name, label_es, label_en FROM support_product_groups WHERE name = 'dessert'")
      .get();

    expect(group).toEqual({ name: "dessert", label_es: "postres", label_en: "desserts" });

    const terms = database
      .prepare(
        "SELECT term, kind FROM support_product_group_terms WHERE group_name = 'dessert' ORDER BY kind, term",
      )
      .all();

    expect(terms).toEqual(
      expect.arrayContaining([
        { term: "postre", kind: "keyword" },
        { term: "postres", kind: "keyword" },
        { term: "pastel", kind: "alternative" },
        { term: "flan", kind: "alternative" },
      ]),
    );
  });
});
