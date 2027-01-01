import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles, statements } from "./support.mjs";

const QUERY_INDEXES = {
  businesses_created_at_idx: { table: "businesses", columns: ["created_at"] },
  businesses_retained_until_idx: { table: "businesses", columns: ["retained_until"] },
  cfdi_invoices_account_id_idx: { table: "cfdi_invoices", columns: ["account_id"] },
  hours_business_id_idx: { table: "hours", columns: ["business_id"] },
  media_owner_id_idx: { table: "media", columns: ["owner_id"] },
  media_business_id_idx: { table: "media", columns: ["business_id"] },
  photos_business_id_idx: { table: "photos", columns: ["business_id"] },
  products_business_id_idx: { table: "products", columns: ["business_id"] },
  services_business_id_idx: { table: "services", columns: ["business_id"] },
  work_entries_business_id_idx: { table: "work_entries", columns: ["business_id"] },
};

function parseCreatedIndex(statement) {
  const match = statement.match(/^CREATE INDEX `([^`]+)` ON `([^`]+)` \(([^)]+)\);$/);

  if (match === null) {
    throw new Error(`not a CREATE INDEX statement: ${statement}`);
  }

  return {
    name: match[1],
    table: match[2],
    columns: match[3].split(",").map((column) => column.trim().replaceAll("`", "")),
  };
}

describe("migration 0034", () => {
  it("creates exactly the ten query indexes with no data change", () => {
    const created = statements("0034_mature_justice.sql");

    expect(created).toHaveLength(10);
    for (const statement of created) {
      expect(statement).toMatch(/^CREATE INDEX `/);
      expect(statement).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE TABLE)\b/i);
    }

    const actual = Object.fromEntries(
      created.map((statement) => {
        const parsed = parseCreatedIndex(statement);

        return [parsed.name, { table: parsed.table, columns: parsed.columns }];
      }),
    );

    expect(actual).toEqual(QUERY_INDEXES);
  });

  it("applies the migration chain with those indexes", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    for (const [name, expected] of Object.entries(QUERY_INDEXES)) {
      const row = database
        .prepare("SELECT tbl_name FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get(name);

      expect(row?.tbl_name).toBe(expected.table);

      const columns = database
        .prepare("SELECT name FROM pragma_index_info(?) ORDER BY seqno")
        .all(name)
        .map((column) => column.name);

      expect(columns).toEqual(expected.columns);
    }
  });
});
