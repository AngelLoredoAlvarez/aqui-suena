import { DatabaseSync } from "node:sqlite";
import { D1SupportBusinessLinkTargets } from "@aqui-suena/api/infrastructure/support/d1/d1-support-link-targets";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { afterEach, describe, expect, it } from "vitest";

const databases: DatabaseSync[] = [];

function database(): DatabaseSync {
  const db = new DatabaseSync(":memory:");

  applyLocalMigrations(db);
  databases.push(db);

  return db;
}

function seed(db: DatabaseSync): void {
  db.prepare("INSERT INTO accounts (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)").run(
    "acc-1",
    "owner@example.com",
    0,
    0,
  );

  const insertBusiness = db.prepare(
    `INSERT INTO businesses
      (id, account_id, name, category, timezone, delivery, hidden_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const [id, name, category, hiddenAt] of [
    ["biz-product", "Repostería La Dulce", "food", null],
    ["biz-service", "Plomería El Buen Caño", "trades", null],
    ["biz-flyer", "Solo Flyer", "other", null],
    ["biz-hidden", "Oculto", "food", 1],
  ] as const) {
    insertBusiness.run(id, "acc-1", name, category, "America/Mexico_City", 1, hiddenAt, 0, 0);
  }

  db.prepare(
    "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run("prod-1", "biz-product", "Pastel", null, 25000, 0);

  db.prepare(
    "INSERT INTO products (id, business_id, name, description, price, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run("prod-hidden", "biz-hidden", "Pastel oculto", null, 25000, 0);

  db.prepare(
    "INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run("svc-1", "biz-service", "Reparación de fugas", null, 40000, 0, 0);

  db.prepare(
    "INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run("svc-hidden", "biz-hidden", "Servicio oculto", null, 40000, 0, 0);

  const insertFlyer = db.prepare(
    `INSERT INTO flyers (id, business_id, url, replaced_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  insertFlyer.run("flyer-1", "biz-flyer", "https://img.example.com/flyer.png", 0, 0, 0);
  insertFlyer.run("flyer-hidden", "biz-hidden", "https://img.example.com/hidden.png", 0, 0, 0);
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("D1SupportBusinessLinkTargets", () => {
  it("marks products and services as catalog and returns the primary flyer", async () => {
    const sqlite = database();

    seed(sqlite);

    const targets = await new D1SupportBusinessLinkTargets(createNodeSqliteD1(sqlite)).load([
      "biz-product",
      "biz-service",
      "biz-flyer",
      "biz-hidden",
      "unknown",
    ]);

    expect(targets.get("biz-product")).toEqual({ hasCatalog: true, flyerId: null });
    expect(targets.get("biz-service")).toEqual({ hasCatalog: true, flyerId: null });
    expect(targets.get("biz-flyer")).toEqual({ hasCatalog: false, flyerId: "flyer-1" });
    expect(targets.get("biz-hidden")).toEqual({ hasCatalog: false, flyerId: null });
    expect(targets.get("unknown")).toEqual({ hasCatalog: false, flyerId: null });
  });

  it("returns an empty map for no ids", async () => {
    const sqlite = database();

    await expect(
      new D1SupportBusinessLinkTargets(createNodeSqliteD1(sqlite)).load([]),
    ).resolves.toEqual(new Map());
  });
});
