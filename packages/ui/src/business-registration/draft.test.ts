import {
  createEmptyBusinessDraft,
  updateBusinessCatalog,
  updateBusinessClassification,
  updateBusinessDetails,
  updateBusinessFlyer,
  updateBusinessPlan,
} from "@aqui-suena/ui/business-registration/draft";
import {
  businessDetailsPath,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration/routes";
import { businessRegistrationResumePath } from "@aqui-suena/ui/business-registration/step-navigation";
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
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      plan: {
        planId: null,
        billingPeriod: "annual",
      },
      flyer: {
        ownsMedia: false,
      },
      catalog: {
        products: [],
        services: [],
        workEntries: [],
        workPhotos: { ownsMedia: false },
      },
    });
  });

  it("updates catalog sections without losing other steps", () => {
    const product = {
      id: "product-1",
      name: "Cuernito",
      priceCents: 4000,
      description: "",
      ingredients: [],
      allergens: [],
      partCode: "",
      brand: "",
      condition: null,
      warranty: "",
      compatibility: [],
      ownsMedia: true,
    };

    const withProducts = updateBusinessCatalog(
      updateBusinessDetails(createEmptyBusinessDraft(), { name: "Casa Rosa" }),
      { products: [product] },
    );

    expect(withProducts.catalog.products).toEqual([product]);
    expect(withProducts.catalog.workPhotos).toEqual({ ownsMedia: false });
    expect(withProducts.details.name).toBe("Casa Rosa");

    const withDeclaration = updateBusinessCatalog(withProducts, {
      workPhotos: { ownsMedia: true },
    });

    expect(withDeclaration.catalog.workPhotos).toEqual({ ownsMedia: true });
    expect(withDeclaration.catalog.products).toEqual([product]);
  });

  it("updates the flyer ownership declaration without losing other steps", () => {
    const draft = updateBusinessFlyer(
      updateBusinessDetails(createEmptyBusinessDraft(), { name: "Casa Rosa" }),
      { ownsMedia: true },
    );

    expect(draft.flyer).toEqual({ ownsMedia: true });
    expect(draft.details.name).toBe("Casa Rosa");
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
      subcategory: "electrician",
    });

    expect(trades.classification).toEqual({
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    });

    const food = updateBusinessClassification(trades, { category: "food" });

    expect(food.classification).toEqual({
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });

  it("drops legacy custom categories and subcategories from the draft", () => {
    const other = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "other",
      categoryOther: "Librería",
    });

    expect(other.classification).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    const trade = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "trades",
      subcategory: "other-trade",
      subcategoryOther: "Herrería",
    });

    expect(trade.classification).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    const professional = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "professional",
      subcategory: "other-professional",
      subcategoryOther: "Arquitectura",
    });

    expect(professional.classification).toEqual({
      category: "professional",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });

  it("keeps each 24-hour service flag only for its matching giro kind", () => {
    const service = updateBusinessClassification(createEmptyBusinessDraft(), {
      category: "trades",
    });

    const emergency = updateBusinessDetails(service, {
      offersEmergency24h: true,
      offers24hService: true,
    });

    expect(emergency.details.offersEmergency24h).toBe(true);
    expect(emergency.details.offers24hService).toBe(false);

    const commerce = updateBusinessDetails(
      updateBusinessClassification(createEmptyBusinessDraft(), { category: "food" }),
      { offersEmergency24h: true, offers24hService: true },
    );

    expect(commerce.details.offersEmergency24h).toBe(false);
    expect(commerce.details.offers24hService).toBe(true);

    const other = updateBusinessDetails(
      updateBusinessClassification(createEmptyBusinessDraft(), {
        category: "other",
        categoryOther: "Librería",
      }),
      { offersEmergency24h: true, offers24hService: true },
    );

    expect(other.details.offersEmergency24h).toBe(false);
    expect(other.details.offers24hService).toBe(false);

    const switched = updateBusinessClassification(emergency, { category: "food" });

    expect(switched.details.offersEmergency24h).toBe(false);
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
      offersEmergency24h: false,
      offers24hService: false,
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
        categoryOther: "Librería",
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
        subcategoryOther: "Arquitectura",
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
  });
});
