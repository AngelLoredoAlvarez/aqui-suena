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

function indexColumns(database, index) {
  return database
    .prepare(`PRAGMA index_info(${index})`)
    .all()
    .map((column) => column.name);
}

function foreignKeys(database, table) {
  return database.prepare(`PRAGMA foreign_key_list(${table})`).all();
}

describe("migration 0021", () => {
  it("stores the report target, reason, IP hash and review state", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const table = columns(database, "content_reports");

    expect(table.get("id")?.pk).toBe(1);
    expect(table.get("target_type")?.notnull).toBe(1);
    expect(table.get("target_id")?.notnull).toBe(1);
    expect(table.get("business_id")?.notnull).toBe(0);
    expect(table.get("reason")?.notnull).toBe(1);
    expect(table.get("details")?.notnull).toBe(0);
    expect(table.get("status")?.notnull).toBe(1);
    expect(table.get("status")?.dflt_value).toBe("'pending'");
    expect(table.get("ip_hash")?.notnull).toBe(0);
    expect(table.get("created_at")?.notnull).toBe(1);
    expect(table.get("reviewed_at")?.notnull).toBe(0);
  });

  it("keeps the report when its business is deleted", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const [foreignKey] = foreignKeys(database, "content_reports");

    expect(foreignKey?.table).toBe("businesses");
    expect(foreignKey?.from).toBe("business_id");
    expect(foreignKey?.on_delete).toBe("SET NULL");
  });

  it("indexes pending reports and reports per business", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const indexes = database.prepare("PRAGMA index_list(content_reports)").all();

    const status = indexes.find((entry) => entry.name === "content_reports_status_created_idx");
    const business = indexes.find((entry) => entry.name === "content_reports_business_created_idx");

    expect(status).toBeDefined();
    expect(indexColumns(database, status.name)).toEqual(["status", "created_at"]);
    expect(business).toBeDefined();
    expect(indexColumns(database, business.name)).toEqual(["business_id", "created_at"]);
  });
});
