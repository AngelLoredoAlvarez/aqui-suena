import type { DatabaseSync } from "node:sqlite";
import { DatabaseSync as Sqlite } from "node:sqlite";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

function fixture(): { database: DatabaseSync; search: D1ProductCatalogSearch } {
  const database = new Sqlite(":memory:");

  applyLocalMigrations(database);

  database.exec(`
    INSERT INTO accounts (id, email, created_at, updated_at)
    VALUES ('acc-1', 'owner@example.com', 1700000000, 1700000000);
    INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
    VALUES
      ('biz-tacos', 'acc-1', 'Tacos El Profe', 'food', 'America/Mexico_City', 1700000000, 1700000000),
      ('biz-hidden', 'acc-1', 'Tacos Ocultos', 'food', 'America/Mexico_City', 1700000000, 1700000000),
      ('biz-pizza', 'acc-1', 'Pizzeria Napoli', 'food', 'America/Mexico_City', 1700000000, 1700000000);
    UPDATE businesses SET hidden_at = 1700000000 WHERE id = 'biz-hidden';
    INSERT INTO products (id, business_id, name, description, price, created_at)
    VALUES
      ('prod-taco', 'biz-tacos', 'Taco de pastor', 'Con piña', 2500, 1700000000),
      ('prod-hidden', 'biz-hidden', 'Taco oculto', 'No visible', 2000, 1700000000),
      ('prod-pizza', 'biz-pizza', 'Pizza margarita', 'Con albahaca', 12000, 1700000000);
  `);

  return {
    database,
    search: new D1ProductCatalogSearch(createNodeSqliteD1(database)),
  };
}

describe("D1ProductCatalogSearch local SQLite", () => {
  it("returns visible matches only", async () => {
    const { search } = fixture();

    const results = await search.searchVisible(productQuery("taco"));

    expect(results.map((result) => result.productId)).toEqual(["prod-taco"]);
    expect(results[0]?.businessName).toBe("Tacos El Profe");
    expect(results[0]?.businessCategory).toBe("food");
    expect(results[0]?.businessAddress).toBeNull();
    expect(results[0]?.businessPhone).toBeNull();
  });

  it("matches dessert products by category", async () => {
    const { database, search } = fixture();

    database
      .prepare(
        "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("prod-cake", "biz-pizza", "Pastel de chocolate", "Con cacao", 25000, 1700000000);

    const results = await search.searchVisible(productQuery("postres"));

    expect(results.map((result) => result.productId)).toEqual(["prod-cake"]);
  });

  it("matches typo product queries against SQLite", async () => {
    const { database, search } = fixture();

    database
      .prepare(
        "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("prod-burger", "biz-pizza", "Hamburguesa clásica", "Con queso", 9500, 1700000000);

    const results = await search.searchVisible(productQuery("hamburguezas"));

    expect(results.map((result) => result.productId)).toEqual(["prod-burger"]);
  });

  it("requires one business to sell every product in a compound query", async () => {
    const { database, search } = fixture();

    database.exec(`
      INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
      VALUES
        ('biz-casera', 'acc-1', 'Comida Casera Riquísima', 'food', 'America/Mexico_City', 1700000000, 1700000000),
        ('biz-agua', 'acc-1', 'Solo Agua', 'food', 'America/Mexico_City', 1700000000, 1700000000);
      INSERT INTO products (id, business_id, name, description, price, created_at)
      VALUES
        ('prod-corrida', 'biz-casera', 'Comida corrida', 'Sopa, guisado, arroz y tortillas', 8500, 1700000000),
        ('prod-agua', 'biz-casera', 'Agua fresca del día', 'Vaso de 12 oz', 2500, 1700000000),
        ('prod-solo-agua', 'biz-agua', 'Agua fresca', 'Vaso', 2500, 1700000000);
    `);

    const results = await search.searchVisible(
      productQuery("el viernes quiero desayunar comida corrida con agua fresca"),
    );

    expect(results.map((result) => result.productId)).toEqual(["prod-agua", "prod-corrida"]);
  });

  it("does not satisfy one product phrase by combining different products", async () => {
    const { database, search } = fixture();

    database.exec(`
      INSERT INTO businesses (id, account_id, name, category, timezone, created_at, updated_at)
      VALUES ('biz-combinado', 'acc-1', 'Combinado', 'food', 'America/Mexico_City', 1700000000, 1700000000);
      INSERT INTO products (id, business_id, name, description, price, created_at)
      VALUES
        ('prod-torta', 'biz-combinado', 'Torta de pollo', null, 6000, 1700000000),
        ('prod-milanesa', 'biz-combinado', 'Milanesa napolitana', null, 9000, 1700000000);
    `);

    const results = await search.searchVisible(productQuery("torta de milanesa"));

    expect(results).toEqual([]);
  });

  it("loads visible products by id and excludes hidden businesses", async () => {
    const { database, search } = fixture();

    database
      .prepare(
        "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("prod-hidden-product", "biz-hidden", "Taco oculto", "No visible", 2000, 1700000000);

    const visible = await search.listVisibleByIds?.([
      "prod-taco",
      "prod-hidden-product",
      "missing",
    ]);

    expect(visible?.map((product) => product.productId)).toEqual(["prod-taco"]);
    expect(visible?.[0]).toMatchObject({
      businessId: "biz-tacos",
      businessName: "Tacos El Profe",
      productName: "Taco de pastor",
      productPrice: 2500,
    });
  });

  it("returns an empty list without ids or with too many ids", async () => {
    const { search } = fixture();

    expect(await search.listVisibleByIds?.([])).toEqual([]);
    expect(
      await search.listVisibleByIds?.(Array.from({ length: 101 }, (_, index) => `id-${index}`)),
    ).toEqual([]);
  });

  it("orders results by business and product name", async () => {
    const { database, search } = fixture();

    database
      .prepare(
        "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("prod-taco-a", "biz-pizza", "Taco de suadero", null, 2800, 1700000000);

    const results = await search.searchVisible(productQuery("taco"));

    expect(results.map((result) => result.productId)).toEqual(["prod-taco-a", "prod-taco"]);
  });
});
