import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import {
  BUSINESS_PLAN_ORDER,
  businessPlanPriceCents,
  DEFAULT_BUSINESS_BILLING_PERIOD,
  formatBusinessPlanPrice,
  isBusinessBillingPeriod,
  recommendedBusinessPlan,
} from "@aqui-suena/ui/business-registration/plan";
import { describe, expect, it } from "vitest";

describe("business registration plan model", () => {
  it("orders the three plans from the shared catalog", () => {
    expect(BUSINESS_PLAN_ORDER).toEqual(["community", "trades", "commerce"]);
  });

  it("defaults the billing period to annual and validates known periods", () => {
    expect(DEFAULT_BUSINESS_BILLING_PERIOD).toBe("annual");
    expect(isBusinessBillingPeriod("annual")).toBe(true);
    expect(isBusinessBillingPeriod("monthly")).toBe(true);
    expect(isBusinessBillingPeriod("weekly")).toBe(false);
    expect(isBusinessBillingPeriod(null)).toBe(false);
  });

  it("recommends a plan from the selected giro", () => {
    for (const category of [
      "food",
      "beverages",
      "auto-parts",
      "hardware",
      "computing",
      "clothing",
    ] as const) {
      expect(recommendedBusinessPlan(category)).toBe("commerce");
    }

    for (const category of ["trades", "professional", "health", "beauty"] as const) {
      expect(recommendedBusinessPlan(category)).toBe("trades");
    }

    expect(recommendedBusinessPlan("other")).toBe("community");
    expect(recommendedBusinessPlan(null)).toBe("community");
    expect(recommendedBusinessPlan(undefined)).toBe("community");
  });

  it("covers every taxonomy category in the recommendation mapping", () => {
    for (const category of BUSINESS_CATEGORY_ORDER) {
      expect(["community", "trades", "commerce"]).toContain(recommendedBusinessPlan(category));
    }
  });

  it("reads monthly and annual prices from the plan catalog", () => {
    expect(businessPlanPriceCents("community", "annual")).toBe(0);
    expect(businessPlanPriceCents("trades", "annual")).toBe(99000);
    expect(businessPlanPriceCents("trades", "monthly")).toBe(9900);
    expect(businessPlanPriceCents("commerce", "annual")).toBe(149000);
    expect(businessPlanPriceCents("commerce", "monthly")).toBe(14900);
  });

  it("formats whole-peso prices with thousands separators", () => {
    expect(formatBusinessPlanPrice(0)).toBe("$0");
    expect(formatBusinessPlanPrice(9900)).toBe("$99");
    expect(formatBusinessPlanPrice(99000)).toBe("$990");
    expect(formatBusinessPlanPrice(149000)).toBe("$1,490");
  });
});
