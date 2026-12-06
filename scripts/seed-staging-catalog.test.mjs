import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSeedSql, catalogProblems, parseArgs, SEED_CATALOG } from "./seed-staging-catalog.mjs";

describe("parseArgs", () => {
  it("defaults to a staging dry run", () => {
    assert.deepEqual(parseArgs([]), { apply: false, env: "staging" });
  });

  it("requires an explicit --apply to write", () => {
    assert.deepEqual(parseArgs(["--apply"]), { apply: true, env: "staging" });
  });

  it("accepts staging explicitly", () => {
    assert.deepEqual(parseArgs(["--env", "staging", "--apply"]), {
      apply: true,
      env: "staging",
    });
  });

  it("refuses production and unknown environments", () => {
    assert.throws(() => parseArgs(["--env", "production"]), /staging only/);
    assert.throws(() => parseArgs(["--env", "dev"]), /staging only/);
  });

  it("rejects unknown flags", () => {
    assert.throws(() => parseArgs(["--force"]), /unknown argument/);
  });
});

describe("SEED_CATALOG", () => {
  it("covers the 13 staging businesses with unique deterministic ids", () => {
    assert.equal(SEED_CATALOG.length, 13);

    const businessNames = SEED_CATALOG.map((entry) => entry.businessName);

    const ids = SEED_CATALOG.flatMap((entry) => [
      ...entry.products.map((product) => product.id),
      ...entry.services.map((service) => service.id),
    ]);

    assert.equal(new Set(businessNames).size, businessNames.length);
    assert.equal(new Set(ids).size, ids.length);

    for (const id of ids) {
      assert.match(id, /^seed-[a-z0-9-]+$/);
    }
  });

  it("uses positive integer prices in cents", () => {
    for (const entry of SEED_CATALOG) {
      for (const product of entry.products) {
        assert.ok(Number.isInteger(product.price) && product.price > 0);
      }

      for (const service of entry.services) {
        assert.ok(
          service.basePrice === null ||
            (Number.isInteger(service.basePrice) && service.basePrice > 0),
        );
      }
    }
  });

  it("seeds products for food businesses and services for the laundry", () => {
    const food = SEED_CATALOG.filter((entry) => entry.category === "food");
    const laundry = SEED_CATALOG.find((entry) => entry.businessName === "Lavandería León");

    assert.equal(food.length, 12);
    assert.ok(food.every((entry) => entry.products.length >= 2));
    assert.ok(laundry !== undefined);
    assert.ok(laundry.services.length >= 2);
  });

  it("has no catalog problems", () => {
    assert.deepEqual(catalogProblems(SEED_CATALOG), []);
  });
});

describe("buildSeedSql", () => {
  const sql = buildSeedSql(SEED_CATALOG);

  it("upserts products and services without deleting anything", () => {
    assert.match(sql, /INSERT INTO products/);
    assert.match(sql, /INSERT INTO services/);
    assert.match(sql, /ON CONFLICT\(id\) DO UPDATE/);
    assert.doesNotMatch(sql, /DELETE/i);
    assert.doesNotMatch(sql, /DROP/i);
  });

  it("resolves the current business id by name and uses epoch seconds", () => {
    assert.match(sql, /FROM businesses b\s+WHERE b\.name = 'Repostería La Dulce'/);
    assert.match(sql, /strftime\('%s','now'\)/);
    assert.match(sql, /CAST\(strftime\('%s','now'\) AS INTEGER\)/);
  });

  it("escapes single quotes in names and descriptions", () => {
    const escaped = buildSeedSql([
      {
        businessName: "Negocio O'Higgins",
        category: "food",
        products: [
          {
            id: "seed-negocio-o-higgins-producto",
            name: "Producto O'Higgins",
            description: "Descripción con 'comillas'",
            price: 1000,
          },
        ],
        services: [],
      },
    ]);

    assert.match(escaped, /'Negocio O''Higgins'/);
    assert.match(escaped, /'Producto O''Higgins'/);
    assert.match(escaped, /'Descripción con ''comillas'''/);
  });
});

describe("catalogProblems", () => {
  it("reports duplicate ids, invalid prices and empty entries", () => {
    const problems = catalogProblems([
      {
        businessName: "A",
        category: "food",
        products: [
          { id: "seed-a", name: "Uno", description: null, price: 1000 },
          { id: "seed-a", name: "Dos", description: null, price: 0 },
        ],
        services: [],
      },
      { businessName: "A", category: "food", products: [], services: [] },
    ]);

    assert.ok(problems.some((problem) => problem.includes("duplicate business")));
    assert.ok(problems.some((problem) => problem.includes("duplicate id")));
    assert.ok(problems.some((problem) => problem.includes("invalid price")));
    assert.ok(problems.some((problem) => problem.includes("empty catalog entry")));
  });
});
