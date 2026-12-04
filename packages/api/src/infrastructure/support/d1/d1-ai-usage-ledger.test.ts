import type { AiUsageReserveInput } from "@aqui-suena/api/domain/support/budget/ai-usage";
import { D1AiUsageLedger } from "@aqui-suena/api/infrastructure/support/d1/d1-ai-usage-ledger";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

function input(overrides: Partial<AiUsageReserveInput> = {}): AiUsageReserveInput {
  return {
    day: "2026-12-03",
    scope: "global",
    kind: "chat",
    neurons: 30,
    limits: { dailyNeurons: 10_000, monthlyNeurons: 310_000 },
    ...overrides,
  };
}

describe("D1AiUsageLedger", () => {
  it("reserves with one conditional upsert and returns the reservation", async () => {
    const fake = new FakeD1Database(() => ({ first: { neuron_estimate: 90 } }));
    const ledger = new D1AiUsageLedger(fake.db);

    const reservation = await ledger.reserve(input());

    expect(reservation).toEqual({
      day: "2026-12-03",
      scope: "global",
      kind: "chat",
      neurons: 30,
    });

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)");
    expect(sql).toContain("SELECT ?, ?, ?, 1, ?");
    expect(sql).toContain("ON CONFLICT(day, scope, kind) DO UPDATE SET");
    expect(sql).toContain("neuron_estimate = neuron_estimate + excluded.neuron_estimate");
    expect(sql).toContain("RETURNING neuron_estimate");
    expect(fake.statements[0]?.params).toEqual([
      "2026-12-03",
      "global",
      "chat",
      30,
      10_000,
      "2026-12-03",
      30,
      10_000,
      "2026-12-01",
      30,
      310_000,
      10_000,
      "2026-12-03",
      10_000,
      "2026-12-01",
      310_000,
    ]);
  });

  it("returns null when the conditional statement produces no row", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const ledger = new D1AiUsageLedger(fake.db);

    await expect(ledger.reserve(input())).resolves.toBeNull();
  });

  it("binds a null daily limit when overage is allowed", async () => {
    const fake = new FakeD1Database(() => ({ first: { neuron_estimate: 1 } }));
    const ledger = new D1AiUsageLedger(fake.db);

    await ledger.reserve(
      input({
        kind: "embedding",
        neurons: 1,
        limits: { dailyNeurons: null, monthlyNeurons: 310_000 },
      }),
    );

    const params = fake.statements[0]?.params ?? [];

    expect(params[4]).toBeNull();
    expect(params[11]).toBeNull();
    expect(params[10]).toBe(310_000);
    expect(params[15]).toBe(310_000);
  });

  it("reconciles a reservation to the actual usage", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const ledger = new D1AiUsageLedger(fake.db);

    await ledger.settle({ day: "2026-12-03", scope: "global", kind: "chat", neurons: 30 }, 12);

    expect(normalizeSql(fake.statements[0]?.sql)).toBe(
      "UPDATE ai_usage SET neuron_estimate = MAX(0, neuron_estimate - ? + ?) WHERE day = ? AND scope = ? AND kind = ?",
    );
    expect(fake.statements[0]?.params).toEqual([30, 12, "2026-12-03", "global", "chat"]);
  });

  it("propagates storage failures to the policy", async () => {
    const fake = new FakeD1Database(() => {
      throw new Error("d1 unavailable");
    });

    const ledger = new D1AiUsageLedger(fake.db);

    await expect(ledger.reserve(input())).rejects.toThrow("d1 unavailable");
  });

  it("counts a scoped event without touching neuron totals", async () => {
    const fake = new FakeD1Database(() => ({ first: { count: 3 } }));
    const ledger = new D1AiUsageLedger(fake.db);

    const granted = await ledger.reserveCount({
      day: "2026-12-03",
      scope: "ip:hash",
      kind: "vision",
      limit: 10,
    });

    expect(granted).toBe(true);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)");
    expect(sql).toContain("SELECT ?, ?, ?, 1, 0");
    expect(sql).toContain("DO UPDATE SET count = count + 1");
    expect(sql).toContain("WHERE count + 1 <= ?");
    expect(sql).toContain("RETURNING count");
    expect(fake.statements[0]?.params).toEqual(["2026-12-03", "ip:hash", "vision", 10, 10]);
  });

  it("returns false when the count cap is reached", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const ledger = new D1AiUsageLedger(fake.db);

    await expect(
      ledger.reserveCount({ day: "2026-12-03", scope: "ip:hash", kind: "vision", limit: 1 }),
    ).resolves.toBe(false);
  });
});
