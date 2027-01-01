import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

describe("migration 0030", () => {
  it("adds the plan selection with an annual default", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = new Map(
      database
        .prepare("PRAGMA table_info(business_drafts)")
        .all()
        .map((column) => [column.name, column]),
    );

    expect(columns.has("plan_id")).toBe(true);
    expect(columns.get("plan_id")?.notnull).toBe(0);
    expect(columns.get("billing_period")?.notnull).toBe(1);
    expect(columns.get("billing_period")?.dflt_value).toBe("'annual'");
  });
});
