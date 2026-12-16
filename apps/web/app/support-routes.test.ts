import { supportLinkPath } from "@aqui-suena/web/app/support-routes";
import { describe, expect, it } from "vitest";

describe("supportLinkPath", () => {
  it("maps a business link to the static business route", () => {
    expect(supportLinkPath({ kind: "business", businessId: "biz-1" })).toBe("/business?id=biz-1");
  });

  it("maps a product link with its product id", () => {
    expect(supportLinkPath({ kind: "product", businessId: "biz-1", productId: "prod-1" })).toBe(
      "/product?id=prod-1",
    );
  });

  it("maps a flyer link to the business detail with the flyer query param", () => {
    expect(supportLinkPath({ kind: "flyer", businessId: "biz-1", flyerId: "flyer-1" })).toBe(
      "/business?id=biz-1&flyer=flyer-1",
    );
  });

  it("falls back to the business route when the flyer id is missing", () => {
    expect(supportLinkPath({ kind: "flyer", businessId: "biz-1" })).toBe("/business?id=biz-1");
  });

  it("encodes identifiers", () => {
    expect(supportLinkPath({ kind: "business", businessId: "a b" })).toBe("/business?id=a%20b");
  });

  it("falls back to the business route when the product id is missing", () => {
    expect(supportLinkPath({ kind: "product", businessId: "biz-1" })).toBe("/business?id=biz-1");
  });
});
