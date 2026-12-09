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
