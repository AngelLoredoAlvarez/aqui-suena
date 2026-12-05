import { D1ContentReports } from "@aqui-suena/api/infrastructure/support/d1/d1-content-reports";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const ROW = {
  id: "report-1",
  target_type: "business",
  target_id: "biz-1",
  business_id: "biz-1",
  reason: "illegal",
  details: "Cobra sin dar servicio",
  status: "pending",
  ip_hash: "ip-hash",
  created_at: 1796472000,
  reviewed_at: null,
};

describe("D1ContentReports", () => {
  it("inserts a report and keeps the provided timestamp", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1ContentReports(fake.db);
    const createdAt = new Date("2026-12-05T12:00:00Z");

    const report = await repository.create({
      id: "report-1",
      targetType: "business",
      targetId: "biz-1",
      businessId: "biz-1",
      reason: "illegal",
      details: "Cobra sin dar servicio",
      ipHash: "ip-hash",
      createdAt,
    });

    expect(report).toMatchObject({
      id: "report-1",
      targetType: "business",
      businessId: "biz-1",
      reason: "illegal",
      status: "pending",
      createdAt,
      reviewedAt: null,
    });
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("INSERT INTO content_reports");
    expect(fake.statements[0]?.params).toEqual([
      "report-1",
      "business",
      "biz-1",
      "biz-1",
      "illegal",
      "Cobra sin dar servicio",
      "pending",
      "ip-hash",
      1796472000,
      null,
    ]);
  });

  it("lists reports by status, newest first, with the page window", async () => {
    const fake = new FakeD1Database(() => ({ all: [ROW] }));
    const repository = new D1ContentReports(fake.db);

    const page = await repository.list({ status: "pending", limit: 20, offset: 40 });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.createdAt).toEqual(new Date("2026-12-05T12:00:00Z"));
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    );
    expect(fake.statements[0]?.params).toEqual(["pending", 20, 40]);
  });

  it("gets a report by id", async () => {
    const fake = new FakeD1Database(() => ({ first: ROW }));
    const repository = new D1ContentReports(fake.db);

    const report = await repository.getById("report-1");

    expect(report?.id).toBe("report-1");
    expect(fake.statements[0]?.params).toEqual(["report-1"]);
  });

  it("returns null for a missing report", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1ContentReports(fake.db);

    await expect(repository.getById("missing")).resolves.toBeNull();
  });

  it("updates the review state and returns the fresh row", async () => {
    const reviewed = {
      ...ROW,
      status: "actioned",
      reviewed_at: 1796475600,
    };

    const fake = new FakeD1Database((statement) =>
      normalizeSql(statement.sql).startsWith("UPDATE")
        ? { run: { success: true, changes: 1 } }
        : { first: reviewed },
    );

    const repository = new D1ContentReports(fake.db);

    const report = await repository.updateStatus({
      id: "report-1",
      status: "actioned",
      reviewedAt: new Date("2026-12-05T13:00:00Z"),
    });

    expect(report?.status).toBe("actioned");
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("UPDATE content_reports");
    expect(fake.statements[0]?.params).toEqual(["actioned", 1796475600, "report-1"]);
  });

  it("returns null when the report to update is gone", async () => {
    const fake = new FakeD1Database((statement) =>
      normalizeSql(statement.sql).startsWith("UPDATE")
        ? { run: { success: true, changes: 0 } }
        : { first: null },
    );

    const repository = new D1ContentReports(fake.db);

    await expect(
      repository.updateStatus({
        id: "missing",
        status: "dismissed",
        reviewedAt: new Date("2026-12-05T13:00:00Z"),
      }),
    ).resolves.toBeNull();
  });
});
