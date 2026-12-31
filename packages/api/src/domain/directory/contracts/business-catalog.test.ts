import {
  BUSINESS_PRODUCT_ALLERGENS,
  BUSINESS_PRODUCT_CONDITIONS,
  BUSINESS_SERVICE_MODALITIES,
  businessCatalogKind,
  businessDraftCatalogSchema,
  createEmptyBusinessCatalog,
} from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import * as v from "valibot";
import { describe, expect, it } from "vitest";

const PRODUCT = {
  id: "product-1",
  name: "Hot cakes (3 pz)",
  priceCents: 3000,
  description: "Miel maple o lechera, almendras y manzana",
  ingredients: ["Harina de trigo", "Huevo"],
  allergens: ["gluten", "egg"] as const,
  partCode: "",
  brand: "",
  condition: null,
  warranty: "",
  compatibility: [],
  ownsMedia: true,
};

const CATALOG = {
  products: [PRODUCT],
  services: [
    {
      id: "service-1",
      name: "Elaboración de contratos",
      description: "Contratos civiles y mercantiles",
      modality: "in-person" as const,
      priceCents: 150000,
    },
  ],
  workEntries: [
    {
      id: "work-1",
      title: "Cableado completo",
      description: "Cableado completo en casa habitación",
      serviceId: "service-1",
    },
  ],
  workPhotos: { ownsMedia: true },
};

describe("business catalog contract", () => {
  it("parses a valid catalog and empty catalog", () => {
    expect(v.parse(businessDraftCatalogSchema, CATALOG)).toEqual(CATALOG);
    expect(v.parse(businessDraftCatalogSchema, createEmptyBusinessCatalog())).toEqual(
      createEmptyBusinessCatalog(),
    );
    expect(
      v.parse(businessDraftCatalogSchema, {
        ...CATALOG,
        workEntries: [{ ...CATALOG.workEntries[0], serviceId: undefined }],
      }).workEntries[0]?.serviceId,
    ).toBeNull();
  });

  it("exposes the fixed catalog option lists", () => {
    expect(BUSINESS_PRODUCT_CONDITIONS).toEqual(["new", "used", "rebuilt"]);
    expect(BUSINESS_PRODUCT_ALLERGENS).toEqual([
      "gluten",
      "egg",
      "dairy",
      "tree-nuts",
      "soy",
      "shellfish",
    ]);
    expect(BUSINESS_SERVICE_MODALITIES).toEqual(["in-person", "online", "home"]);
  });

  it("rejects invalid products, services and work entries", () => {
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        products: [{ ...PRODUCT, priceCents: 0 }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        products: [{ ...PRODUCT, name: "   " }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        products: [{ ...PRODUCT, allergens: ["peanuts"] }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        products: [{ ...PRODUCT, condition: "broken" }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, { ...CATALOG, products: [PRODUCT, PRODUCT] }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        services: [{ ...CATALOG.services[0], modality: "phone" }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        services: [{ ...CATALOG.services[0], priceCents: 0 }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        workEntries: [{ ...CATALOG.workEntries[0], description: "" }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        workEntries: [{ ...CATALOG.workEntries[0], title: " " }],
      }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, {
        ...CATALOG,
        workEntries: [{ ...CATALOG.workEntries[0], serviceId: " " }],
      }).success,
    ).toBe(false);
    const linkedWorks = [1, 2, 3, 4].map((index) => ({
      ...CATALOG.workEntries[0],
      id: `work-${index}`,
      serviceId: "service-1",
    }));

    expect(
      v.safeParse(businessDraftCatalogSchema, { ...CATALOG, workEntries: linkedWorks.slice(0, 3) })
        .success,
    ).toBe(true);
    expect(
      v.safeParse(businessDraftCatalogSchema, { ...CATALOG, workEntries: linkedWorks }).success,
    ).toBe(false);
    expect(
      v.safeParse(businessDraftCatalogSchema, { ...CATALOG, workPhotos: { ownsMedia: "yes" } })
        .success,
    ).toBe(false);
  });

  it("derives the catalog kind from the plan and giro", () => {
    expect(businessCatalogKind({ category: "food", planId: "commerce" })).toBe("products");
    expect(businessCatalogKind({ category: "trades", planId: "commerce" })).toBe("products");
    expect(businessCatalogKind({ category: "professional", planId: "trades" })).toBe(
      "professional-services",
    );
    expect(businessCatalogKind({ category: "trades", planId: "trades" })).toBe("services");
    expect(businessCatalogKind({ category: "health", planId: "trades" })).toBe("services");
    expect(businessCatalogKind({ category: "food", planId: "community" })).toBeNull();
    expect(businessCatalogKind({ category: "food", planId: null })).toBeNull();
  });
});
