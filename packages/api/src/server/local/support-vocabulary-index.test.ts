import { DatabaseSync } from "node:sqlite";
import { productQueryDisplayLabel } from "@aqui-suena/api/domain/support/answer/support-business-format";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { isKnownVocabularyTerm } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { D1SupportCategoryGroupRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-category-groups";
import { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";
import { createD1Repositories } from "@aqui-suena/api/server/composition/repositories";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

function fixture() {
  const database = new DatabaseSync(":memory:");

  database.exec("PRAGMA foreign_keys = ON");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1700000000, 1700000000);
  `);

  const d1 = createNodeSqliteD1(database);
  const repositories = createD1Repositories(d1);
  const index = new D1SupportVocabularyIndex(d1);
  const groups = new D1SupportCategoryGroupRepository(d1);
  const search = new D1ProductCatalogSearch(d1, groups);

  return { database, d1, repositories, index, groups, search };
}

async function createSushiBusiness(
  repositories: ReturnType<typeof createD1Repositories>,
  name = "Sushi Go",
) {
  const business = await repositories.business.create({
    accountId: "acc-1",
    name,
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "America/Mexico_City",
    delivery: false,
  });

  return business;
}

describe("support vocabulary index on local SQLite", () => {
  it("loads seeded category groups and accepts a data-only category group", async () => {
    const { database, groups } = fixture();
    const seeded = await groups.load();
    const dessert = seeded.find((group) => group.name === "dessert");

    expect(dessert).toMatchObject({
      labelEs: "postres",
      labelEn: "desserts",
      keywords: expect.arrayContaining(["postre", "postres"]),
      alternatives: expect.arrayContaining(["pastel", "flan", "reposteria"]),
    });

    database.exec(`
      INSERT INTO support_product_groups (name, label_es, label_en)
      VALUES ('breakfast', 'desayunos', 'breakfast');
      INSERT INTO support_product_group_terms (group_name, term, kind)
      VALUES
        ('breakfast', 'desayuno', 'keyword'),
        ('breakfast', 'desayunos', 'keyword'),
        ('breakfast', 'hotcakes', 'alternative'),
        ('breakfast', 'huevos', 'alternative');
    `);

    const updated = await groups.load();
    const breakfast = updated.find((group) => group.name === "breakfast");

    expect(breakfast).toMatchObject({
      labelEs: "desayunos",
      labelEn: "breakfast",
      keywords: ["desayuno", "desayunos"],
      alternatives: ["hotcakes", "huevos"],
    });

    const query = productQuery("busco desayunos", updated);

    expect(query.categories[0]).toMatchObject({ name: "breakfast" });
    expect(productQueryDisplayLabel(query, "es")).toBe("desayunos");
    expect(productQueryDisplayLabel(query, "en")).toBe("breakfast");
  });

  it("indexes a newly registered Sushi product and serves typo correction immediately", async () => {
    const { repositories, index, search } = fixture();
    const business = await createSushiBusiness(repositories);

    const product = await repositories.product.create({
      businessId: business.id,
      name: "Sushi de salmón",
      description: "Fresco con aguacate",
      price: 12000,
    });

    expect(await index.candidates("sushi")).toContain("sushi");
    expect(await index.candidates("fresco")).toContain("fresco");
    expect(
      (await search.searchVisible(productQuery("sushi"))).map((item) => item.productId),
    ).toEqual([product.id]);
    expect(
      (await search.searchVisible(productQuery("susji"))).map((item) => item.productId),
    ).toEqual([product.id]);

    const vocabulary = await search.load();

    expect(isKnownVocabularyTerm("sushi", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("fresco", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("aguacate", vocabulary)).toBe(true);
  });

  it("indexes service names and descriptions", async () => {
    const { repositories, index, search } = fixture();
    const business = await createSushiBusiness(repositories);

    await repositories.service.create({
      businessId: business.id,
      name: "Corte de cabello",
      description: "Incluye barba",
      basePrice: 15000,
    });

    expect(await index.candidates("cabello")).toContain("cabello");
    expect(await index.candidates("barba")).toContain("barba");

    const vocabulary = await search.load();

    expect(isKnownVocabularyTerm("cabello", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("barba", vocabulary)).toBe(true);
  });

  it("updates terms on product and business writes and excludes hidden or deleted rows", async () => {
    const { repositories, index, search } = fixture();
    const business = await createSushiBusiness(repositories);

    const product = await repositories.product.create({
      businessId: business.id,
      name: "Sushi de salmón",
      description: "Fresco con aguacate",
      price: 12000,
    });

    await repositories.product.update(product.id, {
      name: "Roll vegano",
      description: "Con aguacate",
    });

    expect(await index.candidates("roll")).toContain("roll");
    expect(await index.candidates("fresco")).not.toContain("fresco");

    await repositories.business.update(business.id, {
      hiddenAt: new Date("2026-12-14T00:00:00Z"),
    });

    expect(await index.candidates("roll")).toEqual([]);
    expect(await search.searchVisible(productQuery("roll"))).toEqual([]);
    expect(isKnownVocabularyTerm("roll", await search.load())).toBe(false);

    await repositories.business.update(business.id, { hiddenAt: null });

    expect(
      (await search.searchVisible(productQuery("roll"))).map((item) => item.productId),
    ).toEqual([product.id]);

    await repositories.product.delete(product.id);

    expect(await index.candidates("roll")).toEqual([]);
    expect(await search.searchVisible(productQuery("roll"))).toEqual([]);

    await repositories.business.delete(business.id);

    expect(await index.candidates("sushi")).toEqual([]);
  });

  it("falls back to live catalog vocabulary when the index is empty or missing", async () => {
    const { database, repositories, search } = fixture();
    const business = await createSushiBusiness(repositories);

    const product = await repositories.product.create({
      businessId: business.id,
      name: "Especial de la casa",
      description: "Sushi fresco",
      price: 12000,
    });

    database.exec("DELETE FROM support_vocabulary_terms");

    expect(
      (await search.searchVisible(productQuery("susji"))).map((item) => item.productId),
    ).toEqual([product.id]);
    expect(isKnownVocabularyTerm("fresco", await search.load())).toBe(true);

    database.exec("DROP TABLE support_vocabulary_terms");

    expect(
      (await search.searchVisible(productQuery("susji"))).map((item) => item.productId),
    ).toEqual([product.id]);
    expect(isKnownVocabularyTerm("fresco", await search.load())).toBe(true);
  });

  it("backfills existing rows and excludes hidden businesses", async () => {
    const { database, index, search } = fixture();

    database.exec(`
      INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
      VALUES
        ('biz-sushi', 'acc-1', 'Sushi Go', 'food', 'America/Mexico_City', 1700000000, 1700000000),
        ('biz-hidden', 'acc-1', 'Sushi Oculto', 'food', 'America/Mexico_City', 1700000000, 1700000000);
      UPDATE businesses SET hidden_at = 1700000000 WHERE id = 'biz-hidden';
      INSERT INTO products (id, business_id, name, description, price, created_at)
      VALUES
        ('prod-sushi', 'biz-sushi', 'Sushi de salmón', 'Fresco', 12000, 1700000000),
        ('prod-hidden', 'biz-hidden', 'Sushi oculto', 'No visible', 12000, 1700000000);
    `);

    const result = await index.rebuildAll();

    expect(result.businesses).toBe(1);
    expect(result.terms).toBeGreaterThan(0);
    expect(await index.candidates("sushi")).toContain("sushi");

    const results = await search.searchVisible(productQuery("susji"));

    expect(results.map((item) => item.productId)).toEqual(["prod-sushi"]);
  });
});
