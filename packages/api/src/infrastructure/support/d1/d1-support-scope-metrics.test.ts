import { D1SupportScopeMetrics } from "@aqui-suena/api/infrastructure/support/d1/d1-support-scope-metrics";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

describe("D1SupportScopeMetrics", () => {
  it("increments a daily counter per rejection reason with zero neurons", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    const metrics = new D1SupportScopeMetrics({
      db: fake.db,
      now: () => new Date("2026-12-04T23:10:00Z"),
    });

    await metrics.record("rules");

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)");
    expect(sql).toContain("VALUES (?, ?, 'scope', 1, 0)");
    expect(sql).toContain("ON CONFLICT(day, scope, kind) DO UPDATE SET count = count + 1");
    expect(fake.statements[0]?.params).toEqual(["2026-12-04", "rejection:rules"]);
  });

  it("propagates storage failures to the caller", async () => {
    const fake = new FakeD1Database(() => {
      throw new Error("d1 unavailable");
    });

    const metrics = new D1SupportScopeMetrics({ db: fake.db });

    await expect(metrics.record("embedding")).rejects.toThrow("d1 unavailable");
  });
});
