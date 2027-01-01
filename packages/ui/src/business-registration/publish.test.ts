import {
  businessPublishRequiresPayment,
  validateBusinessPublishAcceptance,
} from "@aqui-suena/ui/business-registration/publish";
import { describe, expect, it } from "vitest";

describe("business publish model", () => {
  it("requires payment only for paid plans", () => {
    expect(businessPublishRequiresPayment("community")).toBe(false);
    expect(businessPublishRequiresPayment("trades")).toBe(true);
    expect(businessPublishRequiresPayment("commerce")).toBe(true);
    expect(businessPublishRequiresPayment(null)).toBe(false);
    expect(businessPublishRequiresPayment(undefined)).toBe(false);
  });

  it("requires both legal declarations", () => {
    expect(
      validateBusinessPublishAcceptance({ ageConfirmed: false, termsAccepted: false }),
    ).toEqual({ age: "required", terms: "required" });
    expect(validateBusinessPublishAcceptance({ ageConfirmed: true, termsAccepted: false })).toEqual(
      { terms: "required" },
    );
    expect(validateBusinessPublishAcceptance({ ageConfirmed: false, termsAccepted: true })).toEqual(
      { age: "required" },
    );
    expect(validateBusinessPublishAcceptance({ ageConfirmed: true, termsAccepted: true })).toEqual(
      {},
    );
  });
});
