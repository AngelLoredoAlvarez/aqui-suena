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
};

describe("normalizeBusinessDraft", () => {
  it("keeps a consistent classification", () => {
    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "other-trade",
          categoryOther: null,
          subcategoryOther: "Herrería",
        },
        details: { ...emptyDetails, name: "Casa Rosa" },
      }),
    ).toEqual({
      classification: {
        category: "trades",
        subcategory: "other-trade",
        categoryOther: null,
        subcategoryOther: "Herrería",
      },
      details: { ...emptyDetails, name: "Casa Rosa" },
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
      }).classification,
    ).toEqual({
      category: "other",
      subcategory: null,
      categoryOther: "Librería",
      subcategoryOther: null,
    });
  });
});
