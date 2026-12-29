import { DatabaseSync } from "node:sqlite";
import { D1OnboardingReminderRepository } from "@aqui-suena/api/infrastructure/accounts/d1-onboarding-reminder-repository";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const CUTOFF = new Date("2026-12-27T12:00:00Z");
const SENT_AT = new Date("2026-12-29T12:00:00Z");

describe("D1OnboardingReminderRepository", () => {
  it("lists eligible accounts with their locale", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        { id: "acc-1", email: "one@example.com", locale: "en" },
        { id: "acc-2", email: "two@example.com", locale: null },
        { id: "acc-3", email: "three@example.com", locale: "fr" },
      ],
    }));

    const repo = new D1OnboardingReminderRepository(fake.db);

    const candidates = await repo.listCandidates({ createdBefore: CUTOFF, limit: 20 });

    expect(candidates).toEqual([
      { accountId: "acc-1", email: "one@example.com", locale: "en" },
      { accountId: "acc-2", email: "two@example.com", locale: "es-MX" },
      { accountId: "acc-3", email: "three@example.com", locale: "es-MX" },
    ]);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("FROM accounts a");
    expect(sql).toContain("LEFT JOIN account_preferences p");
    expect(sql).toContain("a.deleted_at IS NULL");
    expect(sql).toContain("a.created_at <= ?");
    expect(sql).toContain("p.onboarding_reminder_sent_at IS NULL");
    expect(sql).toContain("NOT EXISTS");
    expect(sql).toContain("FROM businesses b");
    expect(sql).toContain("ORDER BY a.created_at");
    expect(fake.statements[0]?.params).toEqual([toEpoch(CUTOFF), 20]);
  });

  it("marks the reminder as sent in account_preferences", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1OnboardingReminderRepository(fake.db);

    await repo.markSent("acc-1", SENT_AT);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("INSERT INTO account_preferences");
    expect(sql).toContain("onboarding_reminder_sent_at");
    expect(sql).toContain("ON CONFLICT(account_id) DO UPDATE");
    expect(fake.statements[0]?.params).toEqual(["acc-1", toEpoch(SENT_AT), toEpoch(SENT_AT)]);
  });
});

const REAL_DDL = `
  CREATE TABLE accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE TABLE account_preferences (
    account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    locale TEXT NOT NULL DEFAULT 'es-MX',
    onboarding_reminder_sent_at INTEGER,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE businesses (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES accounts(id)
  );
`;

function createD1Adapter(database: DatabaseSync): D1Database {
  return {
    prepare: (sql: string) => {
      let parameters: Array<string | number | bigint | Uint8Array | null> = [];
      const statement = {
        bind: (...values: Array<string | number | bigint | Uint8Array | null>) => {
          parameters = values;

          return statement;
        },
        all: async () => ({ results: database.prepare(sql).all(...parameters) }),
        first: async () => database.prepare(sql).get(...parameters) ?? null,
        run: async () => {
          const result = database.prepare(sql).run(...parameters);

          return { success: true, meta: { changes: Number(result.changes) } };
        },
      };

      return statement;
    },
  } as unknown as D1Database;
}

describe("D1OnboardingReminderRepository real SQLite", () => {
  it("selects only eligible accounts and marks each one once", async () => {
    const database = new DatabaseSync(":memory:");

    database.exec(REAL_DDL);

    const now = new Date("2026-12-29T12:00:00Z");
    const cutoff = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    const insertAccount = database.prepare(
      "INSERT INTO accounts (id, email, created_at, deleted_at) VALUES (?, ?, ?, ?)",
    );

    const insertPreferences = database.prepare(
      "INSERT INTO account_preferences (account_id, locale, onboarding_reminder_sent_at, updated_at) VALUES (?, ?, ?, ?)",
    );

    insertAccount.run(
      "acc-old",
      "old@example.com",
      toEpoch(new Date("2026-12-25T10:00:00Z")),
      null,
    );

    insertPreferences.run("acc-old", "es-MX", null, toEpoch(now));

    insertAccount.run(
      "acc-older",
      "older@example.com",
      toEpoch(new Date("2026-12-24T10:00:00Z")),
      null,
    );

    insertPreferences.run("acc-older", "en", null, toEpoch(now));

    insertAccount.run(
      "acc-new",
      "new@example.com",
      toEpoch(new Date("2026-12-29T11:00:00Z")),
      null,
    );

    insertPreferences.run("acc-new", "es-MX", null, toEpoch(now));

    insertAccount.run(
      "acc-deleted",
      "deleted@deleted.invalid",
      toEpoch(new Date("2026-12-20T10:00:00Z")),
      toEpoch(now),
    );

    insertPreferences.run("acc-deleted", "es-MX", null, toEpoch(now));

    insertAccount.run(
      "acc-business",
      "owner@example.com",
      toEpoch(new Date("2026-12-20T10:00:00Z")),
      null,
    );

    insertPreferences.run("acc-business", "es-MX", null, toEpoch(now));
    database
      .prepare("INSERT INTO businesses (id, account_id) VALUES (?, ?)")
      .run("biz-1", "acc-business");

    insertAccount.run(
      "acc-reminded",
      "reminded@example.com",
      toEpoch(new Date("2026-12-20T10:00:00Z")),
      null,
    );

    insertPreferences.run("acc-reminded", "es-MX", toEpoch(now), toEpoch(now));

    const repo = new D1OnboardingReminderRepository(createD1Adapter(database));

    expect(await repo.listCandidates({ createdBefore: cutoff, limit: 20 })).toEqual([
      { accountId: "acc-older", email: "older@example.com", locale: "en" },
      { accountId: "acc-old", email: "old@example.com", locale: "es-MX" },
    ]);

    await repo.markSent("acc-older", now);

    expect(await repo.listCandidates({ createdBefore: cutoff, limit: 20 })).toEqual([
      { accountId: "acc-old", email: "old@example.com", locale: "es-MX" },
    ]);
    expect(await repo.listCandidates({ createdBefore: cutoff, limit: 1 })).toHaveLength(1);
  });
});
