import {
  validateBusinessProductForm,
  validateBusinessServiceForm,
  validateBusinessWorkEntryForm,
} from "@aqui-suena/ui/business-registration/rules/business-catalog-validation";
import { describe, expect, it } from "vitest";

const PRODUCT = {
  name: "Cuernito",
  priceCents: 4000,
  condition: null,
  ownsMedia: true,
} as const;

describe("validateBusinessProductForm", () => {
  it("accepts a complete product", () => {
    expect(validateBusinessProductForm(PRODUCT)).toEqual({});
  });

  it("requires a name, a positive price and media ownership", () => {
    expect(validateBusinessProductForm({ ...PRODUCT, name: "  " })).toEqual({ name: "required" });
    expect(validateBusinessProductForm({ ...PRODUCT, priceCents: null })).toEqual({
      price: "required",
    });
    expect(validateBusinessProductForm({ ...PRODUCT, priceCents: 0 })).toEqual({
      price: "invalid",
    });
    expect(validateBusinessProductForm({ ...PRODUCT, ownsMedia: false })).toEqual({
      ownsMedia: "required",
    });
  });

  it("derives the template from the business category when none is given", () => {
    expect(
      validateBusinessProductForm({ ...PRODUCT, category: "auto-parts", condition: null }),
    ).toEqual({ condition: "required" });
    expect(
      validateBusinessProductForm({ ...PRODUCT, category: "auto-parts", condition: "new" }),
    ).toEqual({});
    expect(validateBusinessProductForm({ ...PRODUCT, category: "food" })).toEqual({});
  });

  it("prefers an explicit template over the category", () => {
    expect(
      validateBusinessProductForm({
        ...PRODUCT,
        category: "food",
        template: "auto-parts",
        condition: null,
      }),
    ).toEqual({ condition: "required" });

    expect(
      validateBusinessProductForm({
        ...PRODUCT,
        category: "auto-parts",
        template: "generic",
        condition: null,
      }),
    ).toEqual({});
  });

  it("rejects an unknown product condition", () => {
    expect(
      validateBusinessProductForm({
        ...PRODUCT,
        template: "auto-parts",
        condition: "bogus" as never,
      }),
    ).toEqual({ condition: "required" });
  });
});

describe("validateBusinessServiceForm", () => {
  it("requires only a name for trade services", () => {
    expect(validateBusinessServiceForm({ kind: "trade", name: "Cableado" })).toEqual({});
    expect(validateBusinessServiceForm({ kind: "trade", name: " " })).toEqual({
      name: "required",
    });
  });

  it("validates the optional price text", () => {
    expect(
      validateBusinessServiceForm({ kind: "trade", name: "Cableado", priceText: "150" }),
    ).toEqual({});
    expect(
      validateBusinessServiceForm({ kind: "trade", name: "Cableado", priceText: "  " }),
    ).toEqual({});
    expect(
      validateBusinessServiceForm({ kind: "trade", name: "Cableado", priceText: "abc" }),
    ).toEqual({ price: "invalid" });
  });

  it("requires a description and modality for professional services", () => {
    expect(
      validateBusinessServiceForm({
        kind: "professional",
        name: "Contratos",
        description: "Asesoría legal",
        modality: "online",
      }),
    ).toEqual({});

    expect(validateBusinessServiceForm({ kind: "professional", name: "Contratos" })).toEqual({
      description: "required",
      modality: "required",
    });

    expect(
      validateBusinessServiceForm({
        kind: "professional",
        name: "Contratos",
        description: "Asesoría legal",
        modality: null,
      }),
    ).toEqual({ modality: "required" });

    expect(
      validateBusinessServiceForm({
        kind: "professional",
        name: "Contratos",
        description: "Asesoría legal",
        modality: "bogus" as never,
      }),
    ).toEqual({ modality: "required" });
  });
});

describe("validateBusinessWorkEntryForm", () => {
  it("requires a title and a description", () => {
    expect(validateBusinessWorkEntryForm({ title: "Trabajo", description: "Detalle" })).toEqual({});
    expect(validateBusinessWorkEntryForm({ title: " ", description: "Detalle" })).toEqual({
      title: "required",
    });
    expect(validateBusinessWorkEntryForm({ title: "Trabajo", description: " " })).toEqual({
      description: "required",
    });
  });
});
