import { D1SupportCatalogSource } from "@aqui-suena/api/infrastructure/support/d1/d1-support-catalog-source";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

type Rows = {
  businesses?: readonly unknown[];
  products?: readonly unknown[];
  services?: readonly unknown[];
};

function source(rows: Rows): { fake: FakeD1Database; catalog: D1SupportCatalogSource } {
  const fake = new FakeD1Database(({ sql }) => {
    if (sql.includes("FROM businesses")) {
      return { all: rows.businesses ?? [] };
    }

    if (sql.includes("FROM products")) {
      return { all: rows.products ?? [] };
    }

    return { all: rows.services ?? [] };
  });

  return { fake, catalog: new D1SupportCatalogSource(fake.db) };
}

const BUSINESS_ROW = {
  id: "biz-1",
  name: "Taquería Casa Rosa",
  category: "food",
  subcategory: "taqueria",
  category_other: null,
  subcategory_other: null,
};

describe("D1SupportCatalogSource", () => {
  it("lists visible businesses with their products and services", async () => {
    const { fake, catalog } = source({
      businesses: [BUSINESS_ROW],
      products: [
        {
          id: "prod-1",
          business_id: "biz-1",
          name: "Taco al pastor",
          description: "Con piña",
        },
      ],
      services: [{ id: "svc-1", business_id: "biz-1", name: "Pedidos", description: null }],
    });

    const page = await catalog.listVisibleBusinesses({ limit: 5 });

    expect(page).toEqual({
      businesses: [
        {
          id: "biz-1",
          name: "Taquería Casa Rosa",
          category: "food",
          subcategory: "taqueria",
          categoryOther: null,
          subcategoryOther: null,
          products: [{ id: "prod-1", name: "Taco al pastor", description: "Con piña" }],
          services: [{ id: "svc-1", name: "Pedidos", description: null }],
        },
      ],
      nextCursor: null,
    });

    const statements = fake.statements.map((statement) => normalizeSql(statement.sql));

    expect(statements[0]).toContain("FROM businesses WHERE hidden_at IS NULL ORDER BY id LIMIT ?");
    expect(statements[0]).not.toContain("id > ?");
    expect(fake.statements[0]?.params).toEqual([6]);
    expect(statements[1]).toContain("FROM products WHERE business_id IN (?)");
    expect(statements[2]).toContain("FROM services WHERE business_id IN (?)");
  });

  it("returns a cursor while more businesses remain", async () => {
    const { fake, catalog } = source({
      businesses: [BUSINESS_ROW, { ...BUSINESS_ROW, id: "biz-2" }],
    });

    const page = await catalog.listVisibleBusinesses({ limit: 1 });

    expect(page.businesses.map((business) => business.id)).toEqual(["biz-1"]);
    expect(page.nextCursor).toBe("biz-1");
    expect(page.businesses[0]?.products).toEqual([]);
    expect(page.businesses[0]?.services).toEqual([]);
    expect(fake.statements[0]?.params).toEqual([2]);
  });

  it("continues after the cursor", async () => {
    const { fake, catalog } = source({
      businesses: [{ ...BUSINESS_ROW, id: "biz-3" }],
    });

    const page = await catalog.listVisibleBusinesses({ cursor: "biz-2", limit: 2 });

    expect(page.businesses.map((business) => business.id)).toEqual(["biz-3"]);
    expect(page.nextCursor).toBeNull();
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("WHERE hidden_at IS NULL AND id > ?");
    expect(fake.statements[0]?.params).toEqual(["biz-2", 3]);
  });

  it("stops early when there are no visible businesses", async () => {
    const { fake, catalog } = source({});

    const page = await catalog.listVisibleBusinesses({ limit: 3 });

    expect(page).toEqual({ businesses: [], nextCursor: null });
    expect(fake.statements).toHaveLength(1);
  });

  it("clamps a zero or negative limit to one business", async () => {
    const { fake, catalog } = source({ businesses: [] });

    await catalog.listVisibleBusinesses({ limit: 0 });

    expect(fake.statements[0]?.params).toEqual([2]);
  });

  it("truncates a fractional limit", async () => {
    const { fake, catalog } = source({ businesses: [] });

    await catalog.listVisibleBusinesses({ limit: 2.9 });

    expect(fake.statements[0]?.params).toEqual([3]);
  });
});
