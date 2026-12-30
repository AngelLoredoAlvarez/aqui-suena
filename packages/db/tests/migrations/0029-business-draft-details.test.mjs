import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { apply, migrationFiles } from "./support.mjs";

const TARGET_PREFIX = "0029_";

function targetMigration() {
  const file = migrationFiles().find((name) => name.startsWith(TARGET_PREFIX));

  if (file === undefined) {
    throw new Error(`missing ${TARGET_PREFIX}* migration for business draft details`);
  }

  return file;
}

describe("migration 0029", () => {
  it("adds the structured business draft columns with defaults", () => {
    const database = new DatabaseSync(":memory:");

    apply(database, migrationFiles());

    const columns = new Map(
      database
        .prepare("PRAGMA table_info(business_drafts)")
        .all()
        .map((column) => [column.name, column]),
    );

    for (const name of [
      "phone_country",
      "whatsapp_country",
      "weekly_hours",
      "special_hours",
      "delivery_pricing",
      "delivery_conditions",
      "delivery_condition_other",
    ]) {
      expect(columns.has(name)).toBe(true);
    }

    expect(columns.get("phone_country")?.dflt_value).toBe("'MX'");
    expect(columns.get("whatsapp_country")?.dflt_value).toBe("'MX'");
    expect(columns.get("delivery_pricing")?.dflt_value).toBe("'free'");
  });

  it("keeps pre-existing draft rows and fills the default country and pricing", () => {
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
        .prepare(
          "SELECT name, phone, phone_country, whatsapp_country, delivery_pricing, weekly_hours, special_hours, delivery_conditions FROM business_drafts WHERE account_id = 'acc-1'",
        )
        .get(),
    ).toEqual({
      name: "Casa Rosa",
      phone: "4871078749",
      phone_country: "MX",
      whatsapp_country: "MX",
      delivery_pricing: "free",
      weekly_hours: null,
      special_hours: null,
      delivery_conditions: null,
    });
  });
});
