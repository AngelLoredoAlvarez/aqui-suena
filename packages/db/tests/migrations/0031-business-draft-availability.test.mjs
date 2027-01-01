import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

describe("migration 0031", () => {
  it("adds the 24-hour availability flags defaulting to false", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = new Map(
      database
        .prepare("PRAGMA table_info(business_drafts)")
        .all()
        .map((column) => [column.name, column]),
    );

    for (const name of ["offers_emergency_24h", "offers_24h_service"]) {
      expect(columns.get(name)?.notnull).toBe(1);
      expect(columns.get(name)?.dflt_value).toBe("false");
    }
  });
});
