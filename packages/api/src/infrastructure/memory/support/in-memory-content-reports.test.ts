import { InMemoryContentReports } from "@aqui-suena/api/infrastructure/memory/support/in-memory-content-reports";
import { describe, expect, it } from "vitest";

function input(
  id: string,
  overrides: Partial<Parameters<InMemoryContentReports["create"]>[0]> & {
    status?: "pending" | "actioned" | "dismissed";
  } = {},
) {
  return {
    id,
    targetType: "business" as const,
    targetId: "biz-1",
    businessId: "biz-1",
    reason: "illegal" as const,
    details: null,
    ipHash: null,
    createdAt: new Date("2026-12-05T10:00:00Z"),
    status: "pending" as const,
    reviewedAt: null,
    ...overrides,
  };
}

describe("InMemoryContentReports", () => {
  it("stores and reads reports by id", async () => {
    const repository = new InMemoryContentReports();

    const created = await repository.create(input("report-1"));

    expect(created.status).toBe("pending");
    await expect(repository.getById("report-1")).resolves.toEqual(created);
    await expect(repository.getById("missing")).resolves.toBeNull();
  });

  it("filters by status and applies the page window", async () => {
    const repository = new InMemoryContentReports([
      input("report-1", { createdAt: new Date("2026-12-05T10:00:00Z") }),
      input("report-2", { createdAt: new Date("2026-12-05T11:00:00Z") }),
      input("report-3", { createdAt: new Date("2026-12-05T12:00:00Z"), status: "actioned" }),
    ]);

    const pending = await repository.list({ status: "pending", limit: 1, offset: 1 });

    expect(pending.items.map((report) => report.id)).toEqual(["report-1"]);
    expect(pending.nextOffset).toBe(2);

    const actioned = await repository.list({ status: "actioned", limit: 10, offset: 0 });
    expect(actioned.items.map((report) => report.id)).toEqual(["report-3"]);
    expect(actioned.nextOffset).toBeNull();
  });

  it("updates the review state", async () => {
    const repository = new InMemoryContentReports([input("report-1")]);
    const reviewedAt = new Date("2026-12-05T13:00:00Z");

    const report = await repository.updateStatus({
      id: "report-1",
      status: "dismissed",
      reviewedAt,
    });

    expect(report).toMatchObject({ status: "dismissed", reviewedAt });
    await expect(
      repository.updateStatus({ id: "missing", status: "actioned", reviewedAt }),
    ).resolves.toBeNull();
  });
});
