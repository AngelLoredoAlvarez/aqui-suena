import type { Business, BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type {
  ContentReport,
  ContentReportRepository,
} from "@aqui-suena/api/domain/support/reports/content-report";
import { ListContentReports } from "@aqui-suena/api/domain/support/reports/use-cases/list-content-reports";
import { ResolveContentReport } from "@aqui-suena/api/domain/support/reports/use-cases/resolve-content-report";
import { describe, expect, it } from "vitest";

function report(overrides: Partial<ContentReport> = {}): ContentReport {
  return {
    id: "report-1",
    targetType: "business",
    targetId: "biz-1",
    businessId: "biz-1",
    reason: "illegal",
    details: null,
    status: "pending",
    ipHash: "ip-hash",
    createdAt: new Date("2026-12-05T10:00:00Z"),
    reviewedAt: null,
    ...overrides,
  };
}

function setup(reports: ContentReport[] = [report()]) {
  const updates: { id: string; status: string; reviewedAt: Date }[] = [];
  const hides: { id: string; hiddenAt: Date | null | undefined }[] = [];

  const repository = {
    async list(input: { status?: string; limit: number; offset: number }) {
      return {
        items: reports.filter(
          (entry) => input.status === undefined || entry.status === input.status,
        ),
        limit: input.limit,
        offset: input.offset,
        nextOffset: null,
      };
    },
    async getById(id: string) {
      return reports.find((entry) => entry.id === id) ?? null;
    },
    async updateStatus(input: { id: string; status: string; reviewedAt: Date }) {
      updates.push(input);
      const found = reports.find((entry) => entry.id === input.id);

      return found === undefined
        ? null
        : {
            ...found,
            status: input.status as ContentReport["status"],
            reviewedAt: input.reviewedAt,
          };
    },
  } as unknown as Pick<ContentReportRepository, "list" | "getById" | "updateStatus">;

  const businesses = {
    async update(id: string, input: { hiddenAt?: Date | null }) {
      hides.push({ id, hiddenAt: input.hiddenAt });
      return { id } as Business;
    },
  } as unknown as Pick<BusinessRepository, "update">;

  return { repository, businesses, updates, hides };
}

describe("ListContentReports", () => {
  it("lists pending reports by default and clamps the page size", async () => {
    const deps = setup([
      report(),
      report({ id: "report-2", status: "actioned" }),
      report({ id: "report-3" }),
    ]);

    const useCase = new ListContentReports({ reports: deps.repository });

    const result = await useCase.execute({ limit: 500, offset: -3 });

    expect(result.items.map((entry) => entry.id)).toEqual(["report-1", "report-3"]);
    expect(result.limit).toBe(100);
    expect(result.offset).toBe(0);
  });

  it("honors an explicit status filter", async () => {
    const deps = setup([report({ status: "dismissed" })]);
    const useCase = new ListContentReports({ reports: deps.repository });

    const result = await useCase.execute({ status: "dismissed", limit: 10, offset: 0 });

    expect(result.items).toHaveLength(1);
  });
});

describe("ResolveContentReport", () => {
  it("dismisses a report without blocking the business", async () => {
    const deps = setup();

    const useCase = new ResolveContentReport({
      ...deps,
      reports: deps.repository,
      now: () => new Date("2026-12-05T12:00:00Z"),
    });

    const result = await useCase.execute({
      id: "report-1",
      status: "dismissed",
      block: false,
    });

    expect(result.status).toBe("resolved");
    expect(deps.updates).toEqual([
      { id: "report-1", status: "dismissed", reviewedAt: new Date("2026-12-05T12:00:00Z") },
    ]);
    expect(deps.hides).toEqual([]);
  });

  it("hides the offending business when the reviewer blocks it", async () => {
    const deps = setup();

    const useCase = new ResolveContentReport({
      ...deps,
      reports: deps.repository,
      now: () => new Date("2026-12-05T12:00:00Z"),
    });

    const result = await useCase.execute({
      id: "report-1",
      status: "actioned",
      block: true,
    });

    expect(result.status).toBe("resolved");
    expect(deps.hides).toEqual([{ id: "biz-1", hiddenAt: new Date("2026-12-05T12:00:00Z") }]);
    expect(deps.updates).toEqual([
      { id: "report-1", status: "actioned", reviewedAt: new Date("2026-12-05T12:00:00Z") },
    ]);
  });

  it("refuses to block a report without an attached business", async () => {
    const deps = setup([report({ businessId: null })]);
    const useCase = new ResolveContentReport({ ...deps, reports: deps.repository });

    const result = await useCase.execute({
      id: "report-1",
      status: "actioned",
      block: true,
    });

    expect(result).toEqual({ status: "block_unavailable" });
    expect(deps.updates).toEqual([]);
    expect(deps.hides).toEqual([]);
  });

  it("returns not_found for an unknown report", async () => {
    const deps = setup([]);
    const useCase = new ResolveContentReport({ ...deps, reports: deps.repository });

    const result = await useCase.execute({
      id: "missing",
      status: "dismissed",
      block: false,
    });

    expect(result).toEqual({ status: "not_found" });
  });
});
