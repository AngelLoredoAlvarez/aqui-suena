import { reportContentRoute } from "@aqui-suena/ui/report-content/report-route";
import { describe, expect, it } from "vitest";

describe("reportContentRoute", () => {
  it("builds the report route for a business target", () => {
    expect(reportContentRoute({ targetType: "business", targetId: "biz-1" })).toBe(
      "/report?targetType=business&targetId=biz-1",
    );
  });

  it("encodes the target id", () => {
    expect(reportContentRoute({ targetType: "media", targetId: "a b/c" })).toBe(
      "/report?targetType=media&targetId=a%20b%2Fc",
    );
  });
});
