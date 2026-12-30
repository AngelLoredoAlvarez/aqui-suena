import { normalizeBusinessDraft } from "@aqui-suena/api/domain/directory/model/business-draft";
import { describe, expect, it } from "vitest";

const emptyDetails = {
  name: "",
  phone: "",
  phoneCountry: "MX",
  whatsapp: "",
  whatsappCountry: "MX",
  address: "",
  weeklyHours: [],
  specialHours: [],
  delivery: false,
  deliveryPricing: "free" as const,
  deliveryConditions: [],
  deliveryConditionOther: "",
  ownsMedia: false,
  offersEmergency24h: false,
  offers24hService: false,
};

const plan = {
  planId: "trades" as const,
  billingPeriod: "monthly" as const,
};

const flyer = {
  ownsMedia: false,
} as const;

describe("normalizeBusinessDraft", () => {
  it("keeps a consistent classification", () => {
    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "electrician",
          categoryOther: null,
          subcategoryOther: null,
        },
        details: { ...emptyDetails, name: "Casa Rosa" },
        plan,
        flyer,
      }),
    ).toEqual({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: { ...emptyDetails, name: "Casa Rosa" },
      plan,
      flyer,
    });
  });

  it("drops incompatible category and subtype values", () => {
    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "electrician",
          categoryOther: "stale",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
      }).classification,
    ).toEqual({
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "food",
          subcategory: "electrician",
          categoryOther: "stale",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
      }).classification,
    ).toEqual({
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "other",
          subcategory: "electrician",
          categoryOther: "Librería",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
      }).classification,
    ).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "other-trade",
          categoryOther: null,
          subcategoryOther: "Herrería",
        },
        details: emptyDetails,
        plan,
        flyer,
      }).classification,
    ).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });

  it("keeps each 24-hour service flag only for its matching category kind", () => {
    const service = normalizeBusinessDraft({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
    });

    expect(service.details.offersEmergency24h).toBe(true);
    expect(service.details.offers24hService).toBe(false);

    const commerce = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
    });

    expect(commerce.details.offersEmergency24h).toBe(false);
    expect(commerce.details.offers24hService).toBe(true);

    const other = normalizeBusinessDraft({
      classification: {
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
    });

    expect(other.details.offersEmergency24h).toBe(false);
    expect(other.details.offers24hService).toBe(false);
  });

  it("keeps the flyer ownership declaration in the flyer section", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan,
      flyer: { ownsMedia: true },
    });

    expect(normalized.flyer).toEqual({ ownsMedia: true });
  });
});
