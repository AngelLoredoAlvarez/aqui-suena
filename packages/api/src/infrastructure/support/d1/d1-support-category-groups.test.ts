import { D1SupportCategoryGroupRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-category-groups";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

describe("D1SupportCategoryGroupRepository", () => {
  it("loads groups with their keywords and alternatives", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("FROM support_product_groups")) {
        return {
          all: [
            { name: "dessert", label_es: "Postres", label_en: "Desserts" },
            { name: "drink", label_es: "Bebidas", label_en: "Drinks" },
          ],
        };
      }

      return {
        all: [
          { group_name: "dessert", term: "pastel", kind: "keyword" },
          { group_name: "dessert", term: "postre", kind: "alternative" },
          { group_name: "dessert", term: "bogus", kind: "other" },
          { group_name: "drink", term: "agua", kind: "keyword" },
        ],
      };
    });

    const groups = await new D1SupportCategoryGroupRepository(fake.db).load();

    expect(groups).toEqual([
      {
        name: "dessert",
        labelEs: "Postres",
        labelEn: "Desserts",
        keywords: ["pastel"],
        alternatives: ["postre"],
      },
      {
        name: "drink",
        labelEs: "Bebidas",
        labelEn: "Drinks",
        keywords: ["agua"],
        alternatives: [],
      },
    ]);

    const statements = fake.statements.map((statement) => normalizeSql(statement.sql));

    expect(statements[0]).toBe(
      "SELECT name, label_es, label_en FROM support_product_groups ORDER BY name",
    );
    expect(statements[1]).toBe(
      "SELECT group_name, term, kind FROM support_product_group_terms ORDER BY group_name, kind, term",
    );
  });

  it("returns no groups when the catalog has none", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));

    await expect(new D1SupportCategoryGroupRepository(fake.db).load()).resolves.toEqual([]);
  });
});
