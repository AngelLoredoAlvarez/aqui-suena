import { D1ModerationAbuseCounter } from "@aqui-suena/api/infrastructure/support/d1/d1-moderation-abuse-counter";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

describe("D1ModerationAbuseCounter", () => {
  it("blocks a scope after three flagged attempts in the day", async () => {
    const fake = new FakeD1Database(() => ({ first: { blocked: 1 } }));

    const counter = new D1ModerationAbuseCounter({
      db: fake.db,
      now: () => new Date("2026-12-04T08:00:00Z"),
    });

    await expect(counter.isBlocked(["ip:abc", "account:acc-1"])).resolves.toBe(true);

    const sql = normalizeSql(fake.statements[0]?.sql);

    expect(sql).toContain("SELECT 1 AS blocked FROM ai_usage");
    expect(sql).toContain("kind = 'moderation'");
    expect(sql).toContain("scope IN (?, ?)");
    expect(sql).toContain("count >= ?");
    expect(fake.statements[0]?.params).toEqual(["2026-12-04", "ip:abc", "account:acc-1", 3]);
  });

  it("allows a scope below the limit", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const counter = new D1ModerationAbuseCounter({ db: fake.db });

    await expect(counter.isBlocked(["ip:abc"])).resolves.toBe(false);
  });

  it("increments one counter per scope without neurons", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));

    const counter = new D1ModerationAbuseCounter({
      db: fake.db,
      now: () => new Date("2026-12-04T08:00:00Z"),
    });

    await counter.record(["ip:abc", "account:acc-1"]);

    expect(fake.statements).toHaveLength(2);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "ON CONFLICT(day, scope, kind) DO UPDATE SET count = count + 1",
    );
    expect(fake.statements[0]?.params).toEqual(["2026-12-04", "ip:abc"]);
    expect(fake.statements[1]?.params).toEqual(["2026-12-04", "account:acc-1"]);
  });

  it("keeps image abuse in a separate kind", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const counter = new D1ModerationAbuseCounter({ db: fake.db, kind: "image_moderation" });

    await counter.record(["ip:abc"]);

    expect(normalizeSql(fake.statements[0]?.sql)).toContain("'image_moderation'");
  });

  it("fails open when the check store fails and reports it", async () => {
    const errors: string[] = [];

    const counter = new D1ModerationAbuseCounter({
      db: new FakeD1Database(() => {
        throw new Error("d1 unavailable");
      }).db,
      onError: (message) => errors.push(message),
    });

    await expect(counter.isBlocked(["ip:abc"])).resolves.toBe(false);
    expect(errors).toEqual(["moderation-abuse: check failed"]);
  });
});
