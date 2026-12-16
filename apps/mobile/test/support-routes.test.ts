import { supportLinkRoute } from "@aqui-suena/mobile/lib/support-routes";
import { describe, expect, it } from "vitest";

describe("supportLinkRoute", () => {
  it("maps a business link to the business route", () => {
    expect(supportLinkRoute({ kind: "business", businessId: "biz-1" })).toBe("/business/biz-1");
  });

  it("maps a product link with its product id", () => {
    expect(supportLinkRoute({ kind: "product", businessId: "biz-1", productId: "prod-1" })).toBe(
      "/product/prod-1",
    );
  });

  it("maps a flyer link to the business detail with the flyer query param", () => {
    expect(supportLinkRoute({ kind: "flyer", businessId: "biz-1", flyerId: "flyer-1" })).toBe(
      "/business/biz-1?flyer=flyer-1",
    );
  });

  it("falls back to the business route when the flyer id is missing", () => {
    expect(supportLinkRoute({ kind: "flyer", businessId: "biz-1" })).toBe("/business/biz-1");
  });

  it("encodes identifiers", () => {
    expect(supportLinkRoute({ kind: "business", businessId: "a b" })).toBe("/business/a%20b");
  });
});
