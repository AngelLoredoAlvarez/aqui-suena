import { DatabaseSync } from "node:sqlite";
import { FullCatalogRetriever } from "@aqui-suena/api/domain/support/answer/plan-catalog";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import { BuildBusinessProfileEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-business-profile-evidence";
import { D1BusinessDirectoryReader } from "@aqui-suena/api/infrastructure/directory/d1-business-directory-reader";
import { D1ProductRepository } from "@aqui-suena/api/infrastructure/directory/d1-product-repository";
import { D1ServiceRepository } from "@aqui-suena/api/infrastructure/directory/d1-service-repository";
import { D1PlanRepository } from "@aqui-suena/api/infrastructure/plans/d1-plan-repository";
import {
  applyLocalMigrations,
  openLocalDatabase,
} from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { afterEach, describe, expect, it } from "vitest";

const NOW = new Date("2026-12-05T18:00:00Z");

const BUSINESSES = [
  ["biz-bakery", "Repostería La Dulce", "food"],
  ["biz-tacos", "Tacos El Profe", "food"],
  ["biz-pizza", "Pizzeria Napoli", "food"],
  ["biz-hardware", "Ferreteria Lopez", "hardware"],
  ["biz-dentist", "Dentista Sonrisa", "health"],
  ["biz-mechanic", "Taller Mecanico Ruiz", "trades"],
  ["biz-paper", "Papeleria Central", "other"],
  ["biz-flower", "Floreria Luna", "other"],
  ["biz-vet", "Veterinaria Norte", "health"],
  ["biz-laundry", "Lavanderia Burbuja", "trades"],
  ["biz-jewelry", "Joyeria Plata", "other"],
  ["biz-shoes", "Zapateria Paso", "clothing"],
  ["biz-night", "Cafeteria Noche", "food"],
] as const;

const databases: DatabaseSync[] = [];

function database(): DatabaseSync {
  const db = new DatabaseSync(":memory:");

  applyLocalMigrations(db);
  databases.push(db);

  return db;
}

function seedDirectory(db: DatabaseSync): void {
  db.prepare("INSERT INTO accounts (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)").run(
    "acc-1",
    "owner@example.com",
    0,
    0,
  );

  const insertBusiness = db.prepare(
    `INSERT INTO businesses
      (id, account_id, name, category, phone, email, address, timezone, delivery,
       hidden_at, retained_until, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const insertHour = db.prepare(
    "INSERT INTO hours (id, business_id, day, open_minute, close_minute) VALUES (?, ?, ?, ?, ?)",
  );

  for (const [id, name, category] of BUSINESSES) {
    insertBusiness.run(
      id,
      "acc-1",
      name,
      category,
      "+525512345678",
      null,
      "Calle Reforma 10",
      "America/Mexico_City",
      1,
      null,
      null,
      0,
      0,
    );

    insertHour.run(`hour-${id}`, id, 6, 9 * 60, 15 * 60);
  }

  db.prepare(
    `INSERT INTO products (id, business_id, name, description, price, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run("prod-cake", "biz-bakery", "Pastel de chocolate", "Pastel húmedo de chocolate", 25000, 0);

  db.prepare(
    `INSERT INTO products (id, business_id, name, description, price, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run("prod-concha", "biz-bakery", "Concha de vainilla", "Concha esponjosa", 2500, 0);

  db.prepare(
    `INSERT INTO services (id, business_id, name, description, base_price, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run("svc-delivery", "biz-bakery", "Entrega a domicilio", "Entrega en Rioverde", 5000, 0, 0);
}

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];
  reply = "La app maneja tres planes: Comunidad, Oficios & Servicios y Comercios & Catálogo.";

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    return { text: this.reply };
  }
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("support business profiles over local SQLite", () => {
  it("answers what a named business sells with products, services and contact data", async () => {
    const db = database();

    seedDirectory(db);

    const d1 = createNodeSqliteD1(db);
    const answer = new FakeAnswer();

    const profile = new BuildBusinessProfileEvidence({
      directory: new D1BusinessDirectoryReader(d1),
      products: new D1ProductRepository(d1),
      services: new D1ServiceRepository(d1),
      now: () => NOW,
    });

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => [] },
      media: { retrieve: async () => [] },
      profile,
      answer,
      flags: { isEnabled: async () => true },
    });

    answer.reply =
      "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN y ofrece Entrega a domicilio desde $50.00 MXN. Está en Calle Reforma 10.";

    const result = await useCase.execute({
      message: "¿qué vende Repostería La Dulce?",
      locale: "es",
    });

    const system = answer.calls[0]?.system ?? "";

    expect(result.fallback).toBe(false);
    expect(system).toContain("Repostería La Dulce");
    expect(system).toContain("Pastel de chocolate");
    expect(system).toContain("Pastel húmedo de chocolate");
    expect(system).toContain("$250.00 MXN");
    expect(system).toContain("Concha de vainilla");
    expect(system).toContain("Entrega a domicilio");
    expect(system).toContain("$50.00 MXN");
    expect(system).toContain("Calle Reforma 10");
    expect(system).toContain("open_now: true");
    expect(result.links).toEqual([
      {
        kind: "business",
        businessId: "biz-bakery",
        label: "Repostería La Dulce",
        channel: "organic",
      },
      {
        kind: "product",
        businessId: "biz-bakery",
        productId: "prod-cake",
        label: "Pastel de chocolate",
        channel: "organic",
      },
    ]);
  });
});

describe("support plan catalog over local SQLite", () => {
  it("injects all three seeded plans for a count question", async () => {
    const local = await openLocalDatabase(":memory:");

    try {
      const d1 = createNodeSqliteD1(local.database);
      const answer = new FakeAnswer();

      const useCase = new AnswerSupportQuestion({
        plans: new FullCatalogRetriever(new D1PlanRepository(d1)),
        media: { retrieve: async () => [] },
        answer,
        flags: { isEnabled: async () => true },
      });

      answer.reply =
        "La app maneja tres planes: Comunidad, Oficios & Servicios y Comercios & Catálogo.";

      const result = await useCase.execute({
        message: "¿cuántos planes manejan?",
        locale: "es",
      });

      const system = answer.calls[0]?.system ?? "";

      expect(result.fallback).toBe(false);
      expect(system).toContain("Comunidad");
      expect(system).toContain("Oficios & Servicios");
      expect(system).toContain("Comercios & Catálogo");
      expect(system).toContain("Contacto directo");
      expect(system).toContain("Catálogo");
    } finally {
      local.close();
    }
  });
});
