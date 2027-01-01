import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

function columnsOf(database, table) {
  return new Map(
    database
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map((column) => [column.name, column]),
  );
}

describe("migration 0027", () => {
  it("creates the account-scoped business_drafts table with a cascading account reference", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = columnsOf(database, "business_drafts");

    expect(columns.get("account_id")?.pk).toBe(1);
    for (const name of [
      "category",
      "subcategory",
      "category_other",
      "subcategory_other",
      "name",
      "phone",
      "whatsapp",
      "address",
      "hours",
      "delivery",
      "owns_media",
      "updated_at",
    ]) {
      expect(columns.has(name)).toBe(true);
    }
    expect(columns.get("delivery")?.dflt_value).toBe("false");
    expect(columns.get("owns_media")?.dflt_value).toBe("false");

    const foreignKey = database
      .prepare("PRAGMA foreign_key_list(business_drafts)")
      .all()
      .find((key) => key.from === "account_id");

    expect(foreignKey?.table).toBe("accounts");
    expect(foreignKey?.on_delete).toBe("CASCADE");
  });
});
