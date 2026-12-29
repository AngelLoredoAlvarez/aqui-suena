import { DatabaseSync } from "node:sqlite";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { D1BusinessDraftRepository } from "@aqui-suena/api/infrastructure/directory/d1-business-draft-repository";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const SAVED_AT = new Date("2026-12-29T12:00:00Z");

const INPUT = {
  classification: {
    category: "trades" as const,
    subcategory: "electrician" as const,
    categoryOther: null,
    subcategoryOther: null,
  },
  details: {
    name: "Casa Rosa",
    phone: "487 107 8749",
    whatsapp: "487 107 8749",
    address: "Calle Hidalgo 214",
    hours: "Lun a vie 8:00 – 14:00",
    delivery: true,
    ownsMedia: true,
  },
};

describe("D1BusinessDraftRepository", () => {
  it("returns null when the account has no draft", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));

    expect(await new D1BusinessDraftRepository(fake.db).getByAccount("acc-1")).toBeNull();
  });

  it("maps a stored draft row", async () => {
    const fake = new FakeD1Database(() => ({
      first: {
        category: "trades",
        subcategory: "electrician",
        category_other: null,
        subcategory_other: null,
        name: "Casa Rosa",
        phone: "487 107 8749",
        whatsapp: null,
        address: "Calle Hidalgo 214",
        hours: null,
        delivery: 1,
        owns_media: 1,
        updated_at: toEpoch(SAVED_AT),
      },
    }));

    expect(await new D1BusinessDraftRepository(fake.db).getByAccount("acc-1")).toEqual({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Casa Rosa",
        phone: "487 107 8749",
        whatsapp: "",
        address: "Calle Hidalgo 214",
        hours: "",
        delivery: true,
        ownsMedia: true,
      },
      updatedAt: SAVED_AT,
    });
  });

  it("rejects an unknown stored category", async () => {
    const fake = new FakeD1Database(() => ({
      first: {
        category: "invalid",
        subcategory: null,
        category_other: null,
        subcategory_other: null,
        name: "",
        phone: "",
        whatsapp: "",
        address: "",
        hours: "",
        delivery: 0,
        owns_media: 0,
        updated_at: toEpoch(SAVED_AT),
      },
    }));

    await expect(
      new D1BusinessDraftRepository(fake.db).getByAccount("acc-1"),
    ).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("upserts a draft scoped to the account", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1BusinessDraftRepository(fake.db);

    const saved = await repo.save("acc-1", INPUT);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("INSERT INTO business_drafts");
    expect(sql).toContain("ON CONFLICT(account_id) DO UPDATE SET");
    expect(sql).toContain("owns_media = excluded.owns_media");
    expect(fake.statements[0]?.params).toEqual([
      "acc-1",
      "trades",
      "electrician",
      null,
      null,
      "Casa Rosa",
      "487 107 8749",
      "487 107 8749",
      "Calle Hidalgo 214",
      "Lun a vie 8:00 – 14:00",
      1,
      1,
      expect.any(Number),
    ]);
    expect(saved.classification).toEqual(INPUT.classification);
    expect(saved.details).toEqual(INPUT.details);
    expect(saved.updatedAt).toBeInstanceOf(Date);
  });

  it("deletes the draft scoped to the account", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1BusinessDraftRepository(fake.db);

    await repo.deleteByAccount("acc-1");

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "DELETE FROM business_drafts WHERE account_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["acc-1"]);
  });
});

const REAL_DDL = `
  CREATE TABLE accounts (id TEXT PRIMARY KEY);
  CREATE TABLE business_drafts (
    account_id TEXT PRIMARY KEY NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    category TEXT,
    subcategory TEXT,
    category_other TEXT,
    subcategory_other TEXT,
    name TEXT,
    phone TEXT,
    whatsapp TEXT,
    address TEXT,
    hours TEXT,
    delivery INTEGER DEFAULT 0 NOT NULL,
    owns_media INTEGER DEFAULT 0 NOT NULL,
    updated_at INTEGER NOT NULL
  );
`;

function createD1Adapter(database: DatabaseSync): D1Database {
  return {
    prepare: (sql: string) => {
      let parameters: Array<string | number | bigint | Uint8Array | null> = [];
      const statement = {
        bind: (...values: Array<string | number | bigint | Uint8Array | null>) => {
          parameters = values;

          return statement;
        },
        all: async () => ({ results: database.prepare(sql).all(...parameters) }),
        first: async () => database.prepare(sql).get(...parameters) ?? null,
        run: async () => {
          const result = database.prepare(sql).run(...parameters);

          return { success: true, meta: { changes: Number(result.changes) } };
        },
      };

      return statement;
    },
  } as unknown as D1Database;
}

describe("D1BusinessDraftRepository real SQLite", () => {
  it("persists one draft per account, updates it and deletes it", async () => {
    const database = new DatabaseSync(":memory:");

    database.exec(REAL_DDL);
    database.prepare("INSERT INTO accounts (id) VALUES (?)").run("acc-1");
    const repo = new D1BusinessDraftRepository(createD1Adapter(database));

    expect(await repo.getByAccount("acc-1")).toBeNull();

    await repo.save("acc-1", INPUT);
    const first = await repo.getByAccount("acc-1");

    expect(first?.classification).toEqual(INPUT.classification);
    expect(first?.details).toEqual(INPUT.details);

    await repo.save("acc-1", {
      classification: { ...INPUT.classification, category: "food", subcategory: null },
      details: { ...INPUT.details, name: "Desayunos Casa Rosa", delivery: false },
    });
    const updated = await repo.getByAccount("acc-1");

    expect(updated?.classification.category).toBe("food");
    expect(updated?.classification.subcategory).toBeNull();
    expect(updated?.details.name).toBe("Desayunos Casa Rosa");
    expect(updated?.details.delivery).toBe(false);

    await repo.deleteByAccount("acc-1");

    expect(await repo.getByAccount("acc-1")).toBeNull();
  });
});
