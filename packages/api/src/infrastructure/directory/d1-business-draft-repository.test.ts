import { DatabaseSync } from "node:sqlite";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { D1BusinessDraftRepository } from "@aqui-suena/api/infrastructure/directory/d1-business-draft-repository";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const SAVED_AT = new Date("2026-12-29T12:00:00Z");

const CATALOG = {
  products: [],
  services: [
    { id: "service-1", name: "Cableado", description: "", modality: null, priceCents: 50000 },
  ],
  workEntries: [
    {
      id: "work-1",
      title: "Casa habitación",
      description: "Casa habitación",
      serviceId: "service-1",
    },
  ],
  workPhotos: { ownsMedia: true },
};

const INPUT = {
  classification: {
    category: "trades" as const,
    subcategory: "electrician" as const,
    categoryOther: null,
    subcategoryOther: null,
  },
  details: {
    name: "Casa Rosa",
    phone: "4871078749",
    phoneCountry: "MX",
    whatsapp: "4871078749",
    whatsappCountry: "MX",
    address: "Calle Hidalgo 214",
    weeklyHours: [{ day: 1, open: "08:00", close: "14:00" }],
    specialHours: [
      {
        date: "2026-12-25",
        label: "Navidad",
        closed: false,
        ranges: [
          { open: "09:00", close: "13:00" },
          { open: "17:00", close: "21:00" },
        ],
      },
    ],
    delivery: true,
    deliveryPricing: "paid" as const,
    deliveryConditions: ["distance", "other"] as const,
    deliveryConditionOther: "Pedidos foráneos",
    ownsMedia: true,
    offersEmergency24h: true,
    offers24hService: true,
  },
  plan: {
    planId: "trades" as const,
    billingPeriod: "annual" as const,
  },
  flyer: {
    ownsMedia: true,
  },
  catalog: CATALOG,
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
        phone: "4871078749",
        phone_country: "MX",
        whatsapp: null,
        whatsapp_country: "MX",
        address: "Calle Hidalgo 214",
        weekly_hours: null,
        special_hours: null,
        delivery: 1,
        delivery_pricing: "free",
        delivery_conditions: null,
        delivery_condition_other: null,
        owns_media: 1,
        offers_emergency_24h: 1,
        offers_24h_service: 0,
        plan_id: "trades",
        billing_period: "monthly",
        flyer_owns_media: 1,
        catalog: JSON.stringify(CATALOG),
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
        phone: "4871078749",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "Calle Hidalgo 214",
        weeklyHours: [],
        specialHours: [],
        delivery: true,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        ownsMedia: true,
        offersEmergency24h: true,
        offers24hService: false,
      },
      plan: {
        planId: "trades",
        billingPeriod: "monthly",
      },
      flyer: {
        ownsMedia: true,
      },
      catalog: CATALOG,
      updatedAt: SAVED_AT,
    });
  });

  it("defaults a missing stored billing period to annual", async () => {
    const fake = new FakeD1Database(() => ({
      first: {
        category: null,
        subcategory: null,
        category_other: null,
        subcategory_other: null,
        name: null,
        phone: null,
        phone_country: "MX",
        whatsapp: null,
        whatsapp_country: "MX",
        address: null,
        weekly_hours: null,
        special_hours: null,
        delivery: 0,
        delivery_pricing: "free",
        delivery_conditions: null,
        delivery_condition_other: null,
        owns_media: 0,
        offers_emergency_24h: 0,
        offers_24h_service: 0,
        plan_id: null,
        billing_period: null,
        flyer_owns_media: 0,
        catalog: null,
        updated_at: toEpoch(SAVED_AT),
      },
    }));

    const mapped = await new D1BusinessDraftRepository(fake.db).getByAccount("acc-1");

    expect(mapped?.plan).toEqual({
      planId: null,
      billingPeriod: "annual",
    });
    expect(mapped?.catalog).toEqual({
      products: [],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    });
  });

  it("rejects malformed stored catalog JSON or schema", async () => {
    const baseRow = {
      category: null,
      subcategory: null,
      category_other: null,
      subcategory_other: null,
      name: null,
      phone: null,
      phone_country: "MX",
      whatsapp: null,
      whatsapp_country: "MX",
      address: null,
      weekly_hours: null,
      special_hours: null,
      delivery: 0,
      delivery_pricing: "free",
      delivery_conditions: null,
      delivery_condition_other: null,
      owns_media: 0,
      offers_emergency_24h: 0,
      offers_24h_service: 0,
      plan_id: null,
      billing_period: "annual",
      flyer_owns_media: 0,
      catalog: "not-json",
      updated_at: toEpoch(SAVED_AT),
    };

    await expect(
      new D1BusinessDraftRepository(new FakeD1Database(() => ({ first: baseRow })).db).getByAccount(
        "acc-1",
      ),
    ).rejects.toBeInstanceOf(DataIntegrityError);

    await expect(
      new D1BusinessDraftRepository(
        new FakeD1Database(() => ({
          first: { ...baseRow, catalog: JSON.stringify({ products: [], services: [] }) },
        })).db,
      ).getByAccount("acc-1"),
    ).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("rejects an unknown stored plan or billing period", async () => {
    const baseRow = {
      category: null,
      subcategory: null,
      category_other: null,
      subcategory_other: null,
      name: null,
      phone: null,
      phone_country: "MX",
      whatsapp: null,
      whatsapp_country: "MX",
      address: null,
      weekly_hours: null,
      special_hours: null,
      delivery: 0,
      delivery_pricing: "free",
      delivery_conditions: null,
      delivery_condition_other: null,
      owns_media: 0,
      offers_emergency_24h: 0,
      offers_24h_service: 0,
      plan_id: "enterprise",
      billing_period: "annual",
      flyer_owns_media: 0,
      catalog: null,
      updated_at: toEpoch(SAVED_AT),
    };

    await expect(
      new D1BusinessDraftRepository(new FakeD1Database(() => ({ first: baseRow })).db).getByAccount(
        "acc-1",
      ),
    ).rejects.toBeInstanceOf(DataIntegrityError);

    await expect(
      new D1BusinessDraftRepository(
        new FakeD1Database(() => ({
          first: { ...baseRow, plan_id: null, billing_period: "weekly" },
        })).db,
      ).getByAccount("acc-1"),
    ).rejects.toBeInstanceOf(DataIntegrityError);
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
        phone_country: "MX",
        whatsapp: "",
        whatsapp_country: "MX",
        address: "",
        weekly_hours: null,
        special_hours: null,
        delivery: 0,
        delivery_pricing: "free",
        delivery_conditions: null,
        delivery_condition_other: null,
        owns_media: 0,
        offers_emergency_24h: 0,
        offers_24h_service: 0,
        plan_id: null,
        billing_period: "annual",
        flyer_owns_media: 0,
        catalog: null,
        updated_at: toEpoch(SAVED_AT),
      },
    }));

    await expect(
      new D1BusinessDraftRepository(fake.db).getByAccount("acc-1"),
    ).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("rejects a malformed stored flyer declaration flag", async () => {
    const fake = new FakeD1Database(() => ({
      first: {
        category: null,
        subcategory: null,
        category_other: null,
        subcategory_other: null,
        name: null,
        phone: null,
        phone_country: "MX",
        whatsapp: null,
        whatsapp_country: "MX",
        address: null,
        weekly_hours: null,
        special_hours: null,
        delivery: 0,
        delivery_pricing: "free",
        delivery_conditions: null,
        delivery_condition_other: null,
        owns_media: 0,
        offers_emergency_24h: 0,
        offers_24h_service: 0,
        plan_id: null,
        billing_period: "annual",
        flyer_owns_media: 2,
        catalog: null,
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
    expect(sql).toContain("offers_emergency_24h = excluded.offers_emergency_24h");
    expect(sql).toContain("offers_24h_service = excluded.offers_24h_service");
    expect(sql).toContain("plan_id = excluded.plan_id");
    expect(sql).toContain("billing_period = excluded.billing_period");
    expect(sql).toContain("flyer_owns_media = excluded.flyer_owns_media");
    expect(sql).toContain("catalog = excluded.catalog");
    expect(fake.statements[0]?.params).toEqual([
      "acc-1",
      "trades",
      "electrician",
      null,
      null,
      "Casa Rosa",
      "4871078749",
      "MX",
      "4871078749",
      "MX",
      "Calle Hidalgo 214",
      JSON.stringify(INPUT.details.weeklyHours),
      JSON.stringify(INPUT.details.specialHours),
      1,
      "paid",
      JSON.stringify(INPUT.details.deliveryConditions),
      "Pedidos foráneos",
      1,
      1,
      1,
      "trades",
      "annual",
      1,
      JSON.stringify(INPUT.catalog),
      expect.any(Number),
    ]);
    expect(saved.classification).toEqual(INPUT.classification);
    expect(saved.details).toEqual(INPUT.details);
    expect(saved.plan).toEqual(INPUT.plan);
    expect(saved.flyer).toEqual(INPUT.flyer);
    expect(saved.catalog).toEqual(INPUT.catalog);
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
    phone_country TEXT DEFAULT 'MX' NOT NULL,
    whatsapp TEXT,
    whatsapp_country TEXT DEFAULT 'MX' NOT NULL,
    address TEXT,
    hours TEXT,
    weekly_hours TEXT,
    special_hours TEXT,
    delivery INTEGER DEFAULT 0 NOT NULL,
    delivery_pricing TEXT DEFAULT 'free' NOT NULL,
    delivery_conditions TEXT,
    delivery_condition_other TEXT,
    owns_media INTEGER DEFAULT 0 NOT NULL,
    offers_emergency_24h INTEGER DEFAULT 0 NOT NULL,
    offers_24h_service INTEGER DEFAULT 0 NOT NULL,
    plan_id TEXT,
    billing_period TEXT DEFAULT 'annual' NOT NULL,
    flyer_owns_media INTEGER DEFAULT 0 NOT NULL,
    catalog TEXT,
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
    expect(first?.plan).toEqual(INPUT.plan);
    expect(first?.flyer).toEqual(INPUT.flyer);
    expect(first?.catalog).toEqual(INPUT.catalog);

    const updatedCatalog = {
      products: [
        {
          id: "product-1",
          name: "Cuernito",
          priceCents: 4000,
          description: "",
          ingredients: [],
          allergens: [],
          partCode: "",
          brand: "",
          condition: null,
          warranty: "",
          compatibility: [],
          ownsMedia: true,
        },
      ],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };

    await repo.save("acc-1", {
      classification: { ...INPUT.classification, category: "food", subcategory: null },
      details: { ...INPUT.details, name: "Desayunos Casa Rosa", delivery: false },
      plan: { planId: "commerce", billingPeriod: "monthly" },
      flyer: { ownsMedia: false },
      catalog: updatedCatalog,
    });
    const updated = await repo.getByAccount("acc-1");

    expect(updated?.classification.category).toBe("food");
    expect(updated?.classification.subcategory).toBeNull();
    expect(updated?.details.name).toBe("Desayunos Casa Rosa");
    expect(updated?.details.delivery).toBe(false);
    expect(updated?.plan).toEqual({ planId: "commerce", billingPeriod: "monthly" });
    expect(updated?.flyer).toEqual({ ownsMedia: false });
    expect(updated?.catalog).toEqual(updatedCatalog);

    await repo.deleteByAccount("acc-1");

    expect(await repo.getByAccount("acc-1")).toBeNull();
  });
});
