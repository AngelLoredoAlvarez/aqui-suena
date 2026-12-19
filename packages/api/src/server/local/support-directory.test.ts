import { DatabaseSync } from "node:sqlite";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import { BuildDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { D1BusinessDirectoryReader } from "@aqui-suena/api/infrastructure/directory/d1-business-directory-reader";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { afterEach, describe, expect, it } from "vitest";

const NOW = new Date("2026-12-05T18:00:00Z");

const OPEN_BUSINESSES = [
  ["biz-tacos", "Tacos El Profe", "food"],
  ["biz-pizza", "Pizzeria Napoli", "food"],
  ["biz-hardware", "Ferreteria Lopez", "hardware"],
  ["biz-dentist", "Dentista Sonrisa", "health"],
  ["biz-mechanic", "Taller Mecanico Ruiz", "trades"],
  ["biz-paper", "Papeleria Central", "other"],
  ["biz-flower", "Floreria Luna", "other"],
  ["biz-bakery", "Panaderia Sol", "food"],
  ["biz-vet", "Veterinaria Norte", "health"],
  ["biz-laundry", "Lavanderia Burbuja", "trades"],
] as const;

const CLOSED_BUSINESSES = [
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

  for (const [id, name, category] of [...OPEN_BUSINESSES, ...CLOSED_BUSINESSES]) {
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
  }

  for (const [id] of OPEN_BUSINESSES) {
    insertHour.run(`hour-${id}`, id, 6, 9 * 60, 15 * 60);
  }

  for (const [id] of CLOSED_BUSINESSES) {
    insertHour.run(`hour-${id}`, id, 0, 9 * 60, 15 * 60);
  }
}

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];
  reply = "Tacos El Profe está abierto ahora y cierra a las 15:00.";

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    return { text: this.reply };
  }
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("support directory over local SQLite", () => {
  it("answers open product businesses from 13 directory rows with empty media insights", async () => {
    const db = database();

    seedDirectory(db);

    const mediaInsights = db.prepare("SELECT COUNT(*) AS total FROM media_insights").get() as {
      total: number;
    };
    const answer = new FakeAnswer();
    const directory = new BuildDirectoryEvidence({
      directory: new D1BusinessDirectoryReader(createNodeSqliteD1(db)),
      now: () => NOW,
    });
    const productCatalog = {
      async searchVisible() {
        return OPEN_BUSINESSES.map(([id, name, category], index) => ({
          accountId: "acc-1",
          businessId: id,
          businessName: name,
          businessCategory: category,
          businessAddress: "Calle Reforma 10",
          businessPhone: "+525512345678",
          productId: `prod-${index}`,
          productName: "Taco",
          productDescription: null,
          productPrice: 2500,
        }));
      },
    };

    const useCase = new AnswerSupportQuestion({
      plans: { retrieve: async () => [] },
      media: { retrieve: async () => [] },
      directory,
      productCatalog,
      answer,
      flags: { isEnabled: async () => true },
    });

    const result = await useCase.execute({
      message: "que tacos estan abiertos ahora",
      locale: "es",
    });

    expect(mediaInsights.total).toBe(0);
    expect(result.fallback).toBe(false);
    expect(result.reply).toContain("Estos negocios venden tacos, están abiertos ahora:");
    expect(result.reply).toContain("Tacos El Profe");
    expect(answer.calls).toHaveLength(0);
    expect(result.links).toHaveLength(OPEN_BUSINESSES.length);
    expect(result.links).toContainEqual({
      kind: "business",
      businessId: "biz-tacos",
      label: "Tacos El Profe",
      channel: "organic",
    });

    for (const [, name] of CLOSED_BUSINESSES) {
      expect(result.reply).not.toContain(name);
      expect(result.links).not.toContainEqual(expect.objectContaining({ label: name }));
    }
  });
});
