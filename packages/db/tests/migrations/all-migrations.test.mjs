import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, MIGRATIONS, migrationFiles, statements } from "./support.mjs";

const CORE_TABLES = [
  "accounts",
  "businesses",
  "business_drafts",
  "products",
  "services",
  "work_entries",
  "hours",
  "photos",
  "flyers",
  "media",
  "media_insights",
  "subscriptions",
  "payments",
  "cfdi_invoices",
  "plans",
  "stations",
  "support_conversations",
];

describe("migration chain", () => {
  it("has a non-empty, readable SQL file for every migration", () => {
    const files = migrationFiles();

    expect(files.length).toBeGreaterThanOrEqual(35);

    for (const file of files) {
      expect(readFileSync(join(MIGRATIONS, file), "utf8").trim().length).toBeGreaterThan(0);
      expect(statements(file).length).toBeGreaterThan(0);
    }
  });

  it("applies every migration from scratch and exposes the core tables", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const tables = new Set(
      database
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((row) => row.name),
    );

    for (const table of CORE_TABLES) {
      expect(tables.has(table)).toBe(true);
    }
  });
});
