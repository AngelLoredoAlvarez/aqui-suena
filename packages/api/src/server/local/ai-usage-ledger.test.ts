import type { DatabaseSync } from "node:sqlite";
import { DatabaseSync as Sqlite } from "node:sqlite";
import type { AiUsageReserveInput } from "@aqui-suena/api/domain/support/budget/ai-usage";
import { D1AiUsageLedger } from "@aqui-suena/api/infrastructure/support/d1/d1-ai-usage-ledger";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

function fixture(): { database: DatabaseSync; ledger: D1AiUsageLedger } {
  const database = new Sqlite(":memory:");

  applyLocalMigrations(database);

  return { database, ledger: new D1AiUsageLedger(createNodeSqliteD1(database)) };
}

function input(overrides: Partial<AiUsageReserveInput> = {}): AiUsageReserveInput {
  return {
    day: "2026-12-03",
    scope: "global",
    kind: "chat",
    neurons: 30,
    limits: { dailyNeurons: 100, monthlyNeurons: 1_000 },
    ...overrides,
  };
}

function monthlyTotal(database: DatabaseSync): number {
  const row = database
    .prepare("SELECT COALESCE(SUM(neuron_estimate), 0) AS total FROM ai_usage WHERE day >= ?")
    .get("2026-12-01") as { total: number };

  return row.total;
}

describe("D1AiUsageLedger over SQLite", () => {
  it("accumulates count and neuron estimates per day, scope and kind", async () => {
    const { database, ledger } = fixture();

    await ledger.reserve(input());
    await ledger.reserve(input());
    await ledger.reserve(input({ kind: "embedding", neurons: 1 }));

    expect(
      database.prepare("SELECT kind, count, neuron_estimate FROM ai_usage ORDER BY kind").all(),
    ).toEqual([
      { kind: "chat", count: 2, neuron_estimate: 60 },
      { kind: "embedding", count: 1, neuron_estimate: 1 },
    ]);
  });

  it("blocks when the daily limit would be exceeded", async () => {
    const { ledger } = fixture();

    expect(await ledger.reserve(input())).not.toBeNull();
    expect(await ledger.reserve(input())).not.toBeNull();
    expect(await ledger.reserve(input())).not.toBeNull();
    expect(await ledger.reserve(input())).toBeNull();
    expect(await ledger.reserve(input({ neurons: 100 }))).toBeNull();
  });

  it("keeps the total within the daily budget under concurrent reservations", async () => {
    const { database, ledger } = fixture();

    const reservations = await Promise.all(
      Array.from({ length: 10 }, () => ledger.reserve(input())),
    );

    const granted = reservations.filter((reservation) => reservation !== null);

    expect(granted).toHaveLength(3);

    const row = database.prepare("SELECT SUM(neuron_estimate) AS total FROM ai_usage").get() as {
      total: number;
    };

    expect(row.total).toBe(90);
    expect(row.total).toBeLessThanOrEqual(100);
  });

  it("blocks across days when the monthly limit would be exceeded", async () => {
    const { database, ledger } = fixture();

    expect(
      await ledger.reserve(input({ limits: { dailyNeurons: 100, monthlyNeurons: 50 } })),
    ).not.toBeNull();
    expect(
      await ledger.reserve(
        input({ day: "2026-12-04", limits: { dailyNeurons: 100, monthlyNeurons: 50 } }),
      ),
    ).toBeNull();
    expect(
      await ledger.reserve(
        input({
          day: "2026-12-04",
          neurons: 20,
          limits: { dailyNeurons: 100, monthlyNeurons: 50 },
        }),
      ),
    ).not.toBeNull();

    expect(monthlyTotal(database)).toBe(50);
  });

  it("skips the daily limit when overage is allowed", async () => {
    const { database, ledger } = fixture();

    expect(
      await ledger.reserve(
        input({ neurons: 80, limits: { dailyNeurons: null, monthlyNeurons: 1_000 } }),
      ),
    ).not.toBeNull();
    expect(
      await ledger.reserve(
        input({ neurons: 80, limits: { dailyNeurons: null, monthlyNeurons: 1_000 } }),
      ),
    ).not.toBeNull();
    expect(
      await ledger.reserve(
        input({ neurons: 900, limits: { dailyNeurons: null, monthlyNeurons: 1_000 } }),
      ),
    ).toBeNull();

    expect(monthlyTotal(database)).toBe(160);
  });

  it("reconciles a reservation down to the reported usage", async () => {
    const { database, ledger } = fixture();
    const reservation = await ledger.reserve(input());

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    await ledger.settle(reservation, 12);

    expect(database.prepare("SELECT count, neuron_estimate FROM ai_usage").get()).toEqual({
      count: 1,
      neuron_estimate: 12,
    });
  });

  it("never reconciles below zero", async () => {
    const { database, ledger } = fixture();
    const reservation = await ledger.reserve(input({ neurons: 1 }));

    if (reservation === null) {
      throw new Error("expected a reservation");
    }

    await ledger.settle(reservation, 0);

    expect(database.prepare("SELECT neuron_estimate FROM ai_usage").get()).toEqual({
      neuron_estimate: 0,
    });
  });

  it("caps the per-IP image query count without spending neuron budget", async () => {
    const { database, ledger } = fixture();
    const countInput = {
      day: "2026-12-03",
      scope: "ip:hash",
      kind: "vision" as const,
      limit: 2,
    };

    expect(await ledger.reserveCount(countInput)).toBe(true);
    expect(await ledger.reserveCount(countInput)).toBe(true);
    expect(await ledger.reserveCount(countInput)).toBe(false);

    expect(
      database
        .prepare("SELECT count, neuron_estimate FROM ai_usage WHERE scope = ? AND kind = ?")
        .get("ip:hash", "vision"),
    ).toEqual({ count: 2, neuron_estimate: 0 });
  });

  it("keeps count caps independent per scope and day", async () => {
    const { ledger } = fixture();
    const scope = { kind: "vision" as const, limit: 1 };

    expect(await ledger.reserveCount({ ...scope, day: "2026-12-03", scope: "ip:a" })).toBe(true);
    expect(await ledger.reserveCount({ ...scope, day: "2026-12-03", scope: "ip:a" })).toBe(false);
    expect(await ledger.reserveCount({ ...scope, day: "2026-12-03", scope: "ip:b" })).toBe(true);
    expect(await ledger.reserveCount({ ...scope, day: "2026-12-04", scope: "ip:a" })).toBe(true);
  });
});
