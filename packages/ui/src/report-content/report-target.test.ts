import { parseReportTarget } from "@aqui-suena/ui/report-content/report-target";
import { describe, expect, it } from "vitest";

describe("parseReportTarget", () => {
  it("parses a business target from a query string", () => {
    expect(parseReportTarget("business", "biz-1")).toEqual({
      targetType: "business",
      targetId: "biz-1",
    });
  });

  it("takes the first value of a route param array", () => {
    expect(parseReportTarget(["media"], ["med-1", "med-2"])).toEqual({
      targetType: "media",
      targetId: "med-1",
    });
  });

  it("rejects an unknown target type", () => {
    expect(parseReportTarget("station", "x")).toBeNull();
  });

  it("rejects a missing or empty target id", () => {
    expect(parseReportTarget("business", undefined)).toBeNull();
    expect(parseReportTarget("business", "")).toBeNull();
    expect(parseReportTarget(undefined, "biz-1")).toBeNull();
  });
});
