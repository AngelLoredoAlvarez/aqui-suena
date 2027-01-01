import { D1SubscriptionRepository } from "@aqui-suena/api/infrastructure/billing/subscriptions/d1-subscription-repository";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const sampleRow = {
  id: "sub-1",
  account_id: "acc-1",
  plan_id: "trades",
  billing_interval: "monthly",
  status: "active",
  started_at: 1700000000,
  ends_at: 1702678400,
  created_at: 1700000000,
  updated_at: 1700000000,
};

describe("D1SubscriptionRepository", () => {
  it("maps D1 rows into subscriptions (getActive)", async () => {
    const fake = new FakeD1Database(() => ({ first: sampleRow }));
    const repo = new D1SubscriptionRepository(fake.db);

    const sub = await repo.getActive("acc-1");

    expect(sub).not.toBeNull();
    expect(sub?.id).toBe("sub-1");
    expect(sub?.accountId).toBe("acc-1");
    expect(sub?.planId).toBe("trades");
    expect(sub?.billingInterval).toBe("monthly");
    expect(sub?.status).toBe("active");
    expect(sub?.startedAt).toBeInstanceOf(Date);
    expect(sub?.endsAt).toBeInstanceOf(Date);
  });

  it("returns null when no active subscription (getActive)", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repo = new D1SubscriptionRepository(fake.db);

    expect(await repo.getActive("acc-999")).toBeNull();
  });

  it("maps D1 rows into subscriptions (getById)", async () => {
    const fake = new FakeD1Database(() => ({
      first: { ...sampleRow, plan_id: "commerce", status: "cancelled" },
    }));
    const repo = new D1SubscriptionRepository(fake.db);

    const sub = await repo.getById("sub-1");

    expect(sub).not.toBeNull();
    expect(sub?.status).toBe("cancelled");
    expect(sub?.planId).toBe("commerce");
  });

  it("throws DataIntegrityError when a stored status is unknown", async () => {
    const fake = new FakeD1Database(() => ({ first: { ...sampleRow, status: "paused" } }));
    const repo = new D1SubscriptionRepository(fake.db);

    await expect(repo.getById("sub-1")).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("throws DataIntegrityError when a stored plan id is unknown", async () => {
    const fake = new FakeD1Database(() => ({ first: { ...sampleRow, plan_id: "enterprise" } }));
    const repo = new D1SubscriptionRepository(fake.db);

    await expect(repo.getById("sub-1")).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("throws DataIntegrityError when a stored interval is unknown", async () => {
    const fake = new FakeD1Database(() => ({
      first: { ...sampleRow, billing_interval: "weekly" },
    }));
    const repo = new D1SubscriptionRepository(fake.db);

    await expect(repo.getById("sub-1")).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("returns null for non-existent subscription (getById)", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repo = new D1SubscriptionRepository(fake.db);

    expect(await repo.getById("non-existent")).toBeNull();
  });

  it("maps D1 rows into subscriptions (listByAccount)", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        {
          ...sampleRow,
          id: "sub-1",
          plan_id: "community",
          status: "expired",
          started_at: 1690000000,
          ends_at: 1692678400,
          created_at: 1690000000,
          updated_at: 1692678400,
        },
        {
          ...sampleRow,
          id: "sub-2",
          plan_id: "trades",
          status: "active",
          started_at: 1692678400,
          ends_at: 1695356800,
          created_at: 1692678400,
          updated_at: 1692678400,
        },
      ],
    }));
    const repo = new D1SubscriptionRepository(fake.db);

    const list = await repo.listByAccount("acc-1");

    expect(list).toHaveLength(2);
    expect(list[0]?.status).toBe("expired");
    expect(list[1]?.status).toBe("active");
  });

  it("updates subscription status without throwing", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1SubscriptionRepository(fake.db);

    await expect(repo.updateStatus("sub-1", "cancelled")).resolves.toBeUndefined();
  });

  it("updates subscription endsAt without throwing", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1SubscriptionRepository(fake.db);

    await expect(repo.updateEndsAt("sub-1", new Date("2026-02-01"))).resolves.toBeUndefined();
  });

  it("issues UPDATE subscriptions SET ends_at with the right id", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1SubscriptionRepository(fake.db);

    await repo.updateEndsAt("sub-1", new Date("2026-02-01"));

    expect(normalizeSql(fake.statements[0]?.sql)).toContain("UPDATE subscriptions SET ends_at");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("WHERE id = ?");
    expect(fake.statements[0]?.params).toContain("sub-1");
  });

  it("creates an active subscription with its interval", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1SubscriptionRepository(fake.db);
    const startedAt = new Date("2026-11-19T12:00:00Z");
    const endsAt = new Date("2027-11-19T12:00:00Z");

    const sub = await repo.create("acc-1", "trades", startedAt, endsAt, "annual");

    expect(sub).toMatchObject({
      accountId: "acc-1",
      planId: "trades",
      billingInterval: "annual",
      status: "active",
      startedAt,
      endsAt,
      graceEnd: null,
    });
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("billing_interval");
    expect(fake.statements[0]?.params).toEqual([
      sub.id,
      "acc-1",
      "trades",
      "annual",
      toEpoch(startedAt),
      toEpoch(endsAt),
      toEpoch(sub.createdAt),
      toEpoch(sub.updatedAt),
    ]);
  });

  it("renews a subscription to a new end and interval", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repo = new D1SubscriptionRepository(fake.db);
    const endsAt = new Date("2027-11-19T12:00:00Z");

    await repo.renew("sub-1", endsAt, "annual");

    expect(normalizeSql(fake.statements[0]?.sql)).toContain("status = 'active'");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("MAX(COALESCE(ends_at, 0), ?)");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("billing_interval = ?");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("grace_end = NULL");
    expect(fake.statements[0]?.params).toEqual([
      toEpoch(endsAt),
      "annual",
      expect.any(Number),
      "sub-1",
    ]);
  });

  it("lists active subscriptions ending before the deadline", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repo = new D1SubscriptionRepository(fake.db);
    const deadline = new Date("2026-11-26T12:00:00Z");

    const list = await repo.listActiveEndingBefore(deadline, 5);

    expect(list).toHaveLength(1);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("status = 'active'");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("ends_at <= ?");
    expect(fake.statements[0]?.params).toEqual([toEpoch(deadline), 5]);
  });

  it("lists reminder candidates inside the UTC day windows the sweep needs", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repo = new D1SubscriptionRepository(fake.db);
    const now = new Date("2026-11-20T12:00:00Z");

    const list = await repo.listReminderCandidates(now, 5);

    expect(list).toHaveLength(1);
    const sql = normalizeSql(fake.statements[0]?.sql);
    expect(sql).toContain("JOIN accounts a ON a.id = s.account_id");
    expect(sql).toContain("a.deleted_at IS NULL");
    expect(sql).toContain("COALESCE(p.renewal_reminders_enabled, 1) = 1");
    expect(sql).toContain("s.ends_at >= ? AND s.ends_at < ?");
    expect(sql).toContain("r.type = 'renewal_7d'");
    expect(sql).toContain("r.type = 'renewal_1d'");
    expect(sql).toContain("r.period_ends_at = s.ends_at");
    expect(sql).toContain("ORDER BY s.ends_at ASC, s.id ASC");
    expect(fake.statements[0]?.params).toEqual([
      toEpoch(new Date("2026-11-20T00:00:00Z")),
      toEpoch(new Date("2026-11-28T00:00:00Z")),
      toEpoch(new Date("2026-11-22T00:00:00Z")),
      toEpoch(new Date("2026-11-22T00:00:00Z")),
      5,
    ]);
  });

  it("lists grace subscriptions past their deadline", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ ...sampleRow, status: "grace", grace_end: 1700000000 }],
    }));
    const repo = new D1SubscriptionRepository(fake.db);
    const now = new Date("2026-11-26T12:00:00Z");

    const list = await repo.listGraceExpired(now, 5);

    expect(list).toHaveLength(1);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("status = 'grace'");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("grace_end <= ?");
    expect(fake.statements[0]?.params).toEqual([toEpoch(now), 5]);
  });

  it("returns the best active subscription per account in one query", async () => {
    const fake = new FakeD1Database(() => ({
      all: [
        { ...sampleRow, id: "sub-1", account_id: "acc-1", plan_id: "trades", status: "active" },
        { ...sampleRow, id: "sub-2", account_id: "acc-1", plan_id: "commerce", status: "grace" },
        { ...sampleRow, id: "sub-3", account_id: "acc-2", plan_id: "commerce", status: "active" },
      ],
    }));
    const repo = new D1SubscriptionRepository(fake.db);

    const active = await repo.getActiveByAccounts(
      ["acc-1", "acc-2"],
      new Date("2026-11-06T12:00:00Z"),
    );

    expect(active.map((row) => row.id)).toEqual(["sub-1", "sub-3"]);
    expect(fake.statements).toHaveLength(1);
    expect(fake.statements[0]?.sql).toContain("WHERE account_id IN (?, ?)");
  });

  it("skips the query when there are no account ids", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repo = new D1SubscriptionRepository(fake.db);

    expect(await repo.getActiveByAccounts([])).toEqual([]);
    expect(fake.statements).toHaveLength(0);
  });
});
