import {
  createEmptyBusinessDraft,
  updateBusinessClassification,
  updateBusinessDetails,
  updateBusinessPlan,
} from "@aqui-suena/ui/business-registration/draft";
import {
  businessDetailsPath,
  businessRegistrationResumePath,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration/routes";
import { describe, expect, it } from "vitest";

describe("business registration draft model", () => {
  it("creates an empty draft", () => {
    expect(createEmptyBusinessDraft()).toEqual({
      classification: {
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "",
        phone: "",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        ownsMedia: false,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
    });
  });

  it("updates the billing period and selected plan without losing other steps", () => {
    const started = updateBusinessDetails(createEmptyBusinessDraft(), { name: "Casa Rosa" });
    const monthly = updateBusinessPlan(started, { billingPeriod: "monthly" });

    expect(monthly.plan).toEqual({ planId: null, billingPeriod: "monthly" });

    const selected = updateBusinessPlan(monthly, { planId: "trades" });

    expect(selected.plan).toEqual({ planId: "trades", billingPeriod: "monthly" });
    expect(selected.details.name).toBe("Casa Rosa");

    const cleared = updateBusinessPlan(selected, { planId: null });

    expect(cleared.plan).toEqual({ planId: null, billingPeriod: "monthly" });
  });

  it("clears incompatible classification values when the category or subtype changes", () => {
    const trades = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "trades",
      subcategory: "other-trade",
      subcategoryOther: "Herrería",
    });

    expect(trades.classification).toEqual({
      category: "trades",
      subcategory: "other-trade",
      categoryOther: null,
      subcategoryOther: "Herrería",
    });

    const electrician = updateBusinessClassification(trades, {
      subcategory: "electrician",
    });

    expect(electrician.classification.subcategoryOther).toBeNull();

    const food = updateBusinessClassification(electrician, { category: "food" });

    expect(food.classification).toEqual({
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    const other = updateBusinessClassification(food, {
      category: "other",
      categoryOther: "Librería",
    });

    expect(other.classification).toEqual({
      category: "other",
      subcategory: null,
      categoryOther: "Librería",
      subcategoryOther: null,
    });
  });

  it("drops a subtype that does not belong to the selected category", () => {
    const draft = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "trades",
      subcategory: "lawyer",
    });

    expect(draft.classification.subcategory).toBeNull();
  });

  it("merges detail patches without losing previous fields", () => {
    const first = updateBusinessDetails(createEmptyBusinessDraft(), {
      name: "Casa Rosa",
      phone: "4871078749",
    });

    const second = updateBusinessDetails(first, {
      address: "Calle Hidalgo 214",
      delivery: true,
    });

    expect(second.details).toEqual({
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: true,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      ownsMedia: false,
    });
  });
});

describe("businessRegistrationResumePath", () => {
  it("starts at the category step without a complete classification", () => {
    expect(businessRegistrationResumePath(createEmptyBusinessDraft().classification)).toBe(
      "/owner/register",
    );
    expect(
      businessRegistrationResumePath({
        category: "other",
        subcategory: null,
        categoryOther: "  ",
        subcategoryOther: null,
      }),
    ).toBe("/owner/register");
  });

  it("resumes the subcategory step when the subtype is missing", () => {
    expect(
      businessRegistrationResumePath({
        category: "trades",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toBe(businessSubcategoryPath("trades"));
    expect(
      businessRegistrationResumePath({
        category: "professional",
        subcategory: "other-professional",
        categoryOther: null,
        subcategoryOther: " ",
      }),
    ).toBe(businessSubcategoryPath("professional"));
  });

  it("resumes the details step when the classification is complete", () => {
    expect(
      businessRegistrationResumePath({
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toBe(
      businessDetailsPath({
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    );
    expect(
      businessRegistrationResumePath({
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toBe(
      businessDetailsPath({
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      }),
    );
    expect(
      businessRegistrationResumePath({
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      }),
    ).toBe(
      businessDetailsPath({
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      }),
    );
  });
});
