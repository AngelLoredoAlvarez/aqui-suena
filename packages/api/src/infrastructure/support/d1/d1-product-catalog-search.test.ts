import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { isKnownVocabularyTerm } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const sampleRow = {
  id: "prod-taco",
  business_id: "biz-tacos",
  account_id: "acc-tacos",
  name: "Taco de pastor",
  description: "Con piña, cebolla y cilantro",
  price: 2500,
  business_name: "Tacos El Profe",
  category: "food",
  address: "Calle Reforma 10",
  phone: "+525512345678",
};

describe("D1ProductCatalogSearch", () => {
  it("searches visible products and requires every term", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("taco"))).toHaveLength(1);
    expect(await search.searchVisible(productQuery("tacos de bistek"))).toEqual([]);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("JOIN businesses b ON b.id = p.business_id");
    expect(sql).toContain("b.hidden_at IS NULL");
    expect(sql).toContain("ORDER BY b.name COLLATE NOCASE, p.name COLLATE NOCASE, p.id");
    expect(fake.statements[0]?.params).toEqual([1000]);
  });

  it("matches plurals and accent-folded terms", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-cake",
          name: "Pasteles de chocolate",
          description: "Pastel húmedo",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("pastel de chocolate"))).toHaveLength(1);
  });

  it("distinguishes a product from another product that only uses it as a complement", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        { ...sampleRow, id: "prod-apples", name: "Manzanas", description: "Manzana roja" },
        { ...sampleRow, id: "prod-pie", name: "Pay de manzana", description: "Postre casero" },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(
      (await search.searchVisible(productQuery("manzanas"))).map((product) => product.productId),
    ).toEqual(["prod-apples"]);
    expect(
      (await search.searchVisible(productQuery("pay de manzana"))).map(
        (product) => product.productId,
      ),
    ).toEqual(["prod-pie"]);
  });

  it("matches product spelling errors against the visible catalog", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-burger",
          name: "Hamburguesa clásica",
          description: "Con queso",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("hamburguezas"))).toHaveLength(1);
  });

  it("matches split product names with a spelling error", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-cakes",
          name: "Hot cakes",
          description: "Con miel",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("hotkeks"))).toHaveLength(1);
  });

  it("does not fuzzy-match short or unrelated terms", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-salsa",
          name: "Salsa verde",
          description: "Con tomatillo",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("sala"))).toEqual([]);
    expect(await search.searchVisible(productQuery("pizza"))).toEqual([]);
  });

  it("builds a domain vocabulary from products, categories and business names", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-burger",
          name: "Hamburguesa clásica",
          description: "Con queso",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);
    const vocabulary = await search.load();

    expect(isKnownVocabularyTerm("hamburguesa", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("food", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("Tacos El Profe", vocabulary)).toBe(true);
  });

  it("matches terms in the product description", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "prod-special",
          name: "Especial de la casa",
          description: "Tacos de bistek",
        },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("tacos de bistek"))).toHaveLength(1);
  });

  it("matches dessert category products", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        { ...sampleRow, id: "prod-cake", name: "Pastel de chocolate", description: "Con cacao" },
        { ...sampleRow, id: "prod-taco", name: "Taco de pastor", description: "Con piña" },
      ],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    const results = await search.searchVisible(productQuery("postres"));

    expect(results.map((result) => result.productId)).toEqual(["prod-cake"]);
  });

  it("returns no rows and skips the query without terms", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("hola"))).toEqual([]);
    expect(fake.statements).toEqual([]);
  });

  it("bounds the result list", async () => {
    const rows = Array.from({ length: 5 }, (_, index) => ({
      ...sampleRow,
      id: `prod-${index}`,
      name: `Taco ${index}`,
    }));

    const fake = new FakeD1Database(() => ({ all: rows }));

    const search = new D1ProductCatalogSearch(fake.db);

    const results = await search.searchVisible(productQuery("taco"), 2);

    expect(results.map((result) => result.productId)).toEqual(["prod-0", "prod-1"]);
  });

  it("allows the bounded price-search limit", async () => {
    const rows = Array.from({ length: 25 }, (_, index) => ({
      ...sampleRow,
      id: `prod-${index}`,
      name: `Hamburguesa ${index}`,
    }));

    const fake = new FakeD1Database(() => ({ all: rows }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.searchVisible(productQuery("hamburguesa"))).toHaveLength(20);
    expect(await search.searchVisible(productQuery("hamburguesa"), 100)).toHaveLength(25);
  });

  it("lists visible category offerings from products and services", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ name: "Hamburguesa de res" }, { name: "Tacos dorados" }],
    }));

    const search = new D1ProductCatalogSearch(fake.db);

    expect(await search.listVisibleCategoryOfferings("food", 4)).toEqual([
      "Hamburguesa de res",
      "Tacos dorados",
    ]);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("JOIN businesses b ON b.id = p.business_id");
    expect(sql).toContain("JOIN businesses b ON b.id = s.business_id");
    expect(sql).toContain("b.hidden_at IS NULL");
    expect(sql).toContain("b.category = ?");
    expect(fake.statements[0]?.params).toEqual(["food", "food", 4]);
  });
});
