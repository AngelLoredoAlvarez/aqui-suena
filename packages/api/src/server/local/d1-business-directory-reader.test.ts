import { DatabaseSync } from "node:sqlite";
import { D1BusinessDirectoryReader } from "@aqui-suena/api/infrastructure/directory/d1-business-directory-reader";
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

function insertAccount(db: DatabaseSync, id: string): void {
  db.prepare("INSERT INTO accounts (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)").run(
    id,
    `${id}@example.com`,
    0,
    0,
  );
}

function insertBusiness(
  db: DatabaseSync,
  input: {
    id: string;
    accountId: string;
    name: string;
    category: string;
    timezone: string;
    hiddenAt?: number | null;
  },
): void {
  db.prepare(
    `INSERT INTO businesses
      (id, account_id, name, category, phone, email, address, timezone, delivery,
       hidden_at, retained_until, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    input.id,
    input.accountId,
    input.name,
    input.category,
    null,
    null,
    null,
    input.timezone,
    1,
    input.hiddenAt ?? null,
    null,
    0,
    0,
  );
}

function insertHour(
  db: DatabaseSync,
  id: string,
  businessId: string,
  day: number,
  openMinute: number,
  closeMinute: number,
): void {
  db.prepare(
    "INSERT INTO hours (id, business_id, day, open_minute, close_minute) VALUES (?, ?, ?, ?, ?)",
  ).run(id, businessId, day, openMinute, closeMinute);
}

function countingDatabase(db: DatabaseSync): { d1: D1Database; prepares: () => number } {
  const d1 = createNodeSqliteD1(db);

  let prepares = 0;

  return {
    d1: {
      prepare(sql: string) {
        prepares += 1;

        return d1.prepare(sql);
      },
    } as unknown as D1Database,
    prepares: () => prepares,
  };
}

afterEach(() => {
  for (const db of databases.splice(0)) db.close();
});

describe("D1BusinessDirectoryReader", () => {
  it("lists only visible businesses with their hours in two queries", async () => {
    const db = database();

    insertAccount(db, "acc-1");
    insertBusiness(db, {
      id: "biz-food",
      accountId: "acc-1",
      name: "Tacos El Profe",
      category: "food",
      timezone: "America/Mexico_City",
    });
    insertBusiness(db, {
      id: "biz-trades",
      accountId: "acc-1",
      name: "Plomeria Ruiz",
      category: "trades",
      timezone: "America/Mexico_City",
    });
    insertBusiness(db, {
      id: "biz-hidden",
      accountId: "acc-1",
      name: "Taqueria Oculta",
      category: "food",
      timezone: "America/Mexico_City",
      hiddenAt: 1,
    });
    insertHour(db, "hour-food-1", "biz-food", 1, 540, 900);
    insertHour(db, "hour-food-2", "biz-food", 2, 540, 900);
    insertHour(db, "hour-trades", "biz-trades", 1, 480, 1080);
    insertHour(db, "hour-hidden", "biz-hidden", 1, 0, 1440);

    const counter = countingDatabase(db);
    const reader = new D1BusinessDirectoryReader(counter.d1);

    const entries = await reader.listVisible();

    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.business.name)).toEqual([
      "Tacos El Profe",
      "Plomeria Ruiz",
    ]);
    expect(entries[0]?.hours).toEqual([
      { id: "hour-food-1", businessId: "biz-food", day: 1, openMinute: 540, closeMinute: 900 },
      { id: "hour-food-2", businessId: "biz-food", day: 2, openMinute: 540, closeMinute: 900 },
    ]);
    expect(entries[1]?.hours).toEqual([
      { id: "hour-trades", businessId: "biz-trades", day: 1, openMinute: 480, closeMinute: 1080 },
    ]);
    expect(counter.prepares()).toBe(2);
  });

  it("returns no businesses and no hour query on an empty directory", async () => {
    const db = database();
    const counter = countingDatabase(db);
    const reader = new D1BusinessDirectoryReader(counter.d1);

    expect(await reader.listVisible()).toEqual([]);
    expect(counter.prepares()).toBe(1);
  });
});
