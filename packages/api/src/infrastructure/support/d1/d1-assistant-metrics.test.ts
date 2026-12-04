import type { AssistantMetricEvent } from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import { D1AssistantMetrics } from "@aqui-suena/api/infrastructure/support/d1/d1-assistant-metrics";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

function event(overrides: Partial<AssistantMetricEvent> = {}): AssistantMetricEvent {
  return {
    businessId: "biz-1",
    mediaId: "med-1",
    kind: "citation",
    channel: "organic",
    ...overrides,
  };
}

describe("D1AssistantMetrics", () => {
  it("groups events into daily counters", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const metrics = new D1AssistantMetrics(fake.db, () => new Date("2026-12-03T23:00:00Z"));

    await metrics.record([
      event(),
      event({ mediaId: "med-2" }),
      event({ businessId: "biz-2", kind: "impression", channel: "highlighted" }),
    ]);

    expect(fake.statements).toHaveLength(2);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("INSERT INTO assistant_stats");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "ON CONFLICT(day, business_id, kind, channel) DO UPDATE SET",
    );
    expect(fake.statements[0]?.params).toEqual([
      "2026-12-03",
      "biz-1",
      "citation",
      "organic",
      2,
      1796338800,
    ]);
    expect(fake.statements[1]?.params).toEqual([
      "2026-12-03",
      "biz-2",
      "impression",
      "highlighted",
      1,
      1796338800,
    ]);
  });

  it("does nothing without events", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const metrics = new D1AssistantMetrics(fake.db);

    await metrics.record([]);

    expect(fake.statements).toEqual([]);
  });
});
