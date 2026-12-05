import type { Business, BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { Media, MediaRepository } from "@aqui-suena/api/domain/media/media";
import type {
  ContentReport,
  ContentReportRepository,
  CreateContentReportInput,
} from "@aqui-suena/api/domain/support/reports/content-report";
import { SubmitContentReport } from "@aqui-suena/api/domain/support/reports/use-cases/submit-content-report";
import { describe, expect, it } from "vitest";

function business(overrides: Partial<Business> = {}): Business {
  return {
    id: "biz-1",
    accountId: "acc-1",
    name: "Taqueria Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "America/Mexico_City",
    delivery: false,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

function media(overrides: Partial<Media> = {}): Media {
  return {
    id: "med-1",
    ownerId: "acc-1",
    businessId: "biz-1",
    kind: "flyer",
    r2Key: "media/med-1",
    mime: "image/jpeg",
    size: 100,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

function setup(options: { business?: Business | null; media?: Media | null } = {}) {
  const reports: CreateContentReportInput[] = [];

  const repository: Pick<ContentReportRepository, "create"> = {
    async create(input) {
      reports.push(input);
      return { ...input, status: "pending", reviewedAt: null } as ContentReport;
    },
  };

  const businesses = {
    async getById() {
      return options.business === undefined ? business() : options.business;
    },
  } as unknown as Pick<BusinessRepository, "getById">;

  const mediaRepository = {
    async getById() {
      return options.media === undefined ? media() : options.media;
    },
  } as unknown as Pick<MediaRepository, "getById">;

  return { repository, businesses, media: mediaRepository, reports };
}

describe("SubmitContentReport", () => {
  it("records a business report with a trimmed reason detail and IP hash", async () => {
    const deps = setup();

    const useCase = new SubmitContentReport({
      ...deps,
      reports: deps.repository,
      now: () => new Date("2026-12-05T12:00:00Z"),
      id: () => "report-1",
    });

    const result = await useCase.execute({
      targetType: "business",
      targetId: "biz-1",
      reason: "illegal",
      details: "  Cobra sin dar servicio  ",
      ipHash: "ip-hash",
    });

    expect(result.status).toBe("recorded");
    expect(deps.reports).toEqual([
      {
        id: "report-1",
        targetType: "business",
        targetId: "biz-1",
        businessId: "biz-1",
        reason: "illegal",
        details: "Cobra sin dar servicio",
        ipHash: "ip-hash",
        createdAt: new Date("2026-12-05T12:00:00Z"),
      },
    ]);
  });

  it("resolves the business of a media target", async () => {
    const deps = setup({ media: media({ businessId: "biz-2" }) });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await useCase.execute({
      targetType: "media",
      targetId: "med-1",
      reason: "unauthorized",
    });

    expect(deps.reports[0]?.businessId).toBe("biz-2");
  });

  it("resolves a spot target only for spot audio", async () => {
    const deps = setup({ media: media({ kind: "spot-audio" }) });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    const result = await useCase.execute({
      targetType: "spot",
      targetId: "med-1",
      reason: "sexual_violence",
    });

    expect(result.status).toBe("recorded");
    expect(deps.reports[0]?.businessId).toBe("biz-1");
  });

  it("rejects a media target that is spot audio", async () => {
    const deps = setup({ media: media({ kind: "spot-audio" }) });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await expect(
      useCase.execute({ targetType: "media", targetId: "med-1", reason: "other" }),
    ).resolves.toEqual({ status: "target_not_found" });
    expect(deps.reports).toEqual([]);
  });

  it("rejects a spot target that is not spot audio", async () => {
    const deps = setup();
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await expect(
      useCase.execute({ targetType: "spot", targetId: "med-1", reason: "other" }),
    ).resolves.toEqual({ status: "target_not_found" });
    expect(deps.reports).toEqual([]);
  });

  it("rejects an unknown business", async () => {
    const deps = setup({ business: null });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await expect(
      useCase.execute({ targetType: "business", targetId: "missing", reason: "other" }),
    ).resolves.toEqual({ status: "target_not_found" });
    expect(deps.reports).toEqual([]);
  });

  it("rejects an unknown media target", async () => {
    const deps = setup({ media: null });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await expect(
      useCase.execute({ targetType: "media", targetId: "missing", reason: "other" }),
    ).resolves.toEqual({ status: "target_not_found" });
    expect(deps.reports).toEqual([]);
  });

  it("omits blank details and an absent IP hash", async () => {
    const deps = setup();
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    await useCase.execute({
      targetType: "business",
      targetId: "biz-1",
      reason: "impersonation",
      details: "   ",
    });

    expect(deps.reports[0]?.details).toBeNull();
    expect(deps.reports[0]?.ipHash).toBeNull();
  });

  it("records a media report without a business when the media is unattached", async () => {
    const deps = setup({ media: media({ businessId: null }) });
    const useCase = new SubmitContentReport({ ...deps, reports: deps.repository });

    const result = await useCase.execute({
      targetType: "media",
      targetId: "med-1",
      reason: "other",
    });

    expect(result.status).toBe("recorded");
    expect(deps.reports[0]?.businessId).toBeNull();
  });
});
