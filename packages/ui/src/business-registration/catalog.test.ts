import {
  businessPlanQuotas,
  createBusinessCatalogId,
  createEmptyBusinessProduct,
  formatBusinessPriceInput,
  parseBusinessPriceCents,
  sanitizeBusinessPriceInput,
} from "@aqui-suena/ui/business-registration/catalog";
import {
  validateBusinessProductForm,
  validateBusinessServiceForm,
  validateBusinessWorkEntryForm,
} from "@aqui-suena/ui/business-registration/rules/business-catalog-validation";
import { describe, expect, it } from "vitest";

describe("business catalog helpers", () => {
  it("creates a product with the template defaults", () => {
    const auto = createEmptyBusinessProduct("auto-parts");

    expect(auto).toMatchObject({
      id: expect.any(String),
      name: "",
      priceCents: 0,
      description: "",
      ingredients: [],
      allergens: [],
      partCode: "",
      brand: "",
      condition: "new",
      warranty: "",
      compatibility: [],
      ownsMedia: false,
    });

    expect(createEmptyBusinessProduct("food").condition).toBeNull();
    expect(createEmptyBusinessProduct("hardware").condition).toBeNull();
    expect(createBusinessCatalogId("product")).toMatch(/^product-/);
    expect(createBusinessCatalogId("service")).not.toBe(createBusinessCatalogId("service"));
  });

  it("reads quotas from the plan catalog", () => {
    expect(businessPlanQuotas({ planId: "commerce", billingPeriod: "annual" })).toEqual({
      products: 50,
      services: 30,
      workEntries: 10,
      workEntriesPerService: 3,
      photosPerProduct: 3,
      workPhotosPerEntry: 3,
      photosPerService: 3,
    });
    expect(businessPlanQuotas({ planId: "trades", billingPeriod: "annual" })).toMatchObject({
      products: 0,
      services: 30,
      workEntries: 90,
      photosPerService: 3,
    });
    expect(businessPlanQuotas({ planId: null, billingPeriod: "annual" }).products).toBe(0);
    expect(businessPlanQuotas(undefined).services).toBe(0);
  });

  it("sanitizes and parses formatted prices", () => {
    expect(sanitizeBusinessPriceInput("$1,234.5x6")).toBe("1234.56");
    expect(sanitizeBusinessPriceInput("12.345")).toBe("12.34");
    expect(sanitizeBusinessPriceInput("12..3")).toBe("12.3");
    expect(sanitizeBusinessPriceInput(".5")).toBe("0.5");
    expect(sanitizeBusinessPriceInput("-30")).toBe("30");
    expect(sanitizeBusinessPriceInput("")).toBe("");
    expect(parseBusinessPriceCents("$30.00")).toBe(3000);
    expect(parseBusinessPriceCents("30.5")).toBe(3050);
    expect(parseBusinessPriceCents("0")).toBeNull();
    expect(parseBusinessPriceCents("")).toBeNull();
    expect(formatBusinessPriceInput(3000)).toBe("$30.00");
    expect(formatBusinessPriceInput(0)).toBe("");
  });

  it("validates product forms", () => {
    const base = {
      template: "generic" as const,
      name: "Cuernito",
      priceCents: 4000,
      condition: null,
      ownsMedia: true,
    };

    expect(validateBusinessProductForm(base)).toEqual({});
    expect(
      validateBusinessProductForm({
        ...base,
        name: "   ",
        priceCents: null,
        ownsMedia: false,
      }),
    ).toEqual({ name: "required", price: "required", ownsMedia: "required" });
    expect(
      validateBusinessProductForm({
        ...base,
        template: "auto-parts",
        condition: null,
      }),
    ).toEqual({ condition: "required" });
  });

  it("validates service and work entry forms", () => {
    expect(
      validateBusinessServiceForm({
        kind: "professional",
        name: " ",
        description: "",
        modality: null,
      }),
    ).toEqual({ name: "required", description: "required", modality: "required" });
    expect(
      validateBusinessServiceForm({
        kind: "professional",
        name: "Contratos",
        description: "Contratos civiles",
        modality: "online",
      }),
    ).toEqual({});
    expect(
      validateBusinessServiceForm({
        kind: "trade",
        name: "Cableado",
        description: "",
        modality: null,
      }),
    ).toEqual({});
    expect(
      validateBusinessServiceForm({
        kind: "trade",
        name: "Cableado",
        description: "",
        modality: null,
        priceText: "$ 0",
      }),
    ).toEqual({ price: "invalid" });
    expect(
      validateBusinessServiceForm({
        kind: "trade",
        name: "Cableado",
        description: "",
        modality: null,
        priceText: "$250.00",
      }),
    ).toEqual({});
    expect(validateBusinessWorkEntryForm({ title: "", description: " " })).toEqual({
      title: "required",
      description: "required",
    });
    expect(
      validateBusinessWorkEntryForm({
        title: "Cableado",
        description: "Cableado completo",
      }),
    ).toEqual({});
  });
});
