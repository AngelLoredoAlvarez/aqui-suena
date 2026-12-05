import type { ContentReport } from "@aqui-suena/api/domain/support/reports/content-report";
import type {
  SubmitContentReportInput,
  SubmitContentReportResult,
} from "@aqui-suena/api/domain/support/reports/use-cases/submit-content-report";
import { createSupportRouter } from "@aqui-suena/api/server/routers/support";
import { describe, expect, it } from "vitest";

function reporter(result: SubmitContentReportResult) {
  const calls: SubmitContentReportInput[] = [];

  return {
    calls,
    async execute(input: SubmitContentReportInput) {
      calls.push(input);
      return result;
    },
  };
}

function recorded(): SubmitContentReportResult {
  return {
    status: "recorded",
    report: {
      id: "report-1",
      targetType: "business",
      targetId: "biz-1",
      businessId: "biz-1",
      reason: "illegal",
      details: null,
      status: "pending",
      ipHash: "ip-hash",
      createdAt: new Date("2026-12-05T12:00:00Z"),
      reviewedAt: null,
    } as ContentReport,
  };
}

describe("support.reportContent", () => {
  it("records the report with the hashed client IP", async () => {
    const submit = reporter(recorded());

    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      submit,
    );

    const result = await router
      .createCaller({ user: null, clientIpHash: "ip-hash" })
      .reportContent({
        targetType: "business",
        targetId: "biz-1",
        reason: "illegal",
        details: "  Cobra sin dar servicio  ",
      });

    expect(result).toEqual({ recorded: true, id: "report-1" });
    expect(submit.calls).toEqual([
      {
        targetType: "business",
        targetId: "biz-1",
        reason: "illegal",
        details: "  Cobra sin dar servicio  ",
        ipHash: "ip-hash",
      },
    ]);
  });

  it("omits the IP hash when the request has none", async () => {
    const submit = reporter(recorded());

    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      submit,
    );

    await router.createCaller({ user: null }).reportContent({
      targetType: "media",
      targetId: "med-1",
      reason: "other",
    });

    expect(submit.calls[0]).toEqual({
      targetType: "media",
      targetId: "med-1",
      reason: "other",
    });
  });

  it("maps a missing target to NOT_FOUND", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      reporter({ status: "target_not_found" }),
    );

    await expect(
      router.createCaller({ user: null }).reportContent({
        targetType: "business",
        targetId: "missing",
        reason: "other",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("fails closed when the report use case is not wired", async () => {
    const router = createSupportRouter();

    await expect(
      router.createCaller({ user: null }).reportContent({
        targetType: "business",
        targetId: "biz-1",
        reason: "other",
      }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("rejects an empty target id and an unknown reason", async () => {
    const router = createSupportRouter(
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      reporter(recorded()),
    );

    const caller = router.createCaller({ user: null });

    await expect(
      caller.reportContent({ targetType: "business", targetId: "", reason: "other" }),
    ).rejects.toThrow();

    await expect(
      caller.reportContent({
        targetType: "business",
        targetId: "biz-1",
        reason: "spam" as never,
      }),
    ).rejects.toThrow();
  });
});
