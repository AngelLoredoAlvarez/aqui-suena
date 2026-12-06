import {
  isSpecificProductQuery,
  matchesProductQuery,
  productQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import { describe, expect, it } from "vitest";

const dessert = {
  name: "dessert" as const,
  alternatives: expect.arrayContaining(["pastel", "flan", "chocoflan", "carlota", "pay"]),
};

describe("productQuery", () => {
  it("removes list and sell wording", () => {
    expect(productQuery("dame la lista de negocios que vendan tacos")).toMatchObject({
      terms: ["taco"],
      categories: [],
    });
  });

  it("keeps the full product phrase", () => {
    expect(productQuery("¿Dónde hay tacos de bistek?")).toMatchObject({
      terms: ["taco", "bistek"],
      categories: [],
    });
  });

  it("folds accents and plural forms", () => {
    expect(productQuery("¿Cuánto cuestan los pasteles de chocolate?")).toMatchObject({
      terms: ["pastel", "chocolate"],
      categories: [],
    });
  });

  it("deduplicates singular and plural forms", () => {
    expect(productQuery("taco tacos")).toMatchObject({ terms: ["taco"], categories: [] });
  });

  it("detects the dessert category", () => {
    const query = productQuery("dame los negocios que vendan postres");

    expect(query.terms).toEqual([]);
    expect(query.categories).toHaveLength(1);
    expect(query.categories[0]).toMatchObject(dessert);
  });

  it("detects the dessert category in English", () => {
    expect(productQuery("which businesses sell desserts").categories).toHaveLength(1);
  });

  it("ignores generic category words", () => {
    expect(productQuery("¿Dónde hay comida?")).toMatchObject({ terms: [], categories: [] });
  });

  it("ignores messages without product content", () => {
    expect(productQuery("hola")).toMatchObject({ terms: [], categories: [] });
    expect(productQuery("¿Dónde hay negocios abiertos?")).toMatchObject({
      terms: [],
      categories: [],
    });
  });
});

describe("isSpecificProductQuery", () => {
  it("detects list questions about a product", () => {
    expect(isSpecificProductQuery("dame la lista de negocios que vendan tacos")).toBe(true);
    expect(isSpecificProductQuery("negocios con tacos")).toBe(true);
    expect(isSpecificProductQuery("lista de tacos")).toBe(true);
  });

  it("detects category questions", () => {
    expect(isSpecificProductQuery("dame los negocios que vendan postres")).toBe(true);
    expect(isSpecificProductQuery("postres")).toBe(true);
  });

  it("detects where questions and price questions", () => {
    expect(isSpecificProductQuery("¿Dónde hay tacos de bistek?")).toBe(true);
    expect(isSpecificProductQuery("¿Cuánto cuesta el pastel de chocolate?")).toBe(true);
  });

  it("detects short product queries", () => {
    expect(isSpecificProductQuery("tacos")).toBe(true);
  });

  it("ignores generic, operational and empty messages", () => {
    expect(isSpecificProductQuery("¿Dónde hay comida?")).toBe(false);
    expect(isSpecificProductQuery("¿Dónde hay negocios abiertos?")).toBe(false);
    expect(isSpecificProductQuery("hola")).toBe(false);
  });
});

describe("matchesProductQuery", () => {
  it("requires every specific product term", () => {
    expect(matchesProductQuery("Tacos de bistek con salsa", productQuery("tacos de bistek"))).toBe(
      true,
    );
    expect(matchesProductQuery("Taco de pastor", productQuery("tacos de bistek"))).toBe(false);
  });

  it("matches singular queries against plural catalog names", () => {
    expect(matchesProductQuery("Tacos dorados", productQuery("taco"))).toBe(true);
    expect(matchesProductQuery("Galletas de nuez", productQuery("galleta de nuez"))).toBe(true);
  });

  it("folds accents and case", () => {
    expect(matchesProductQuery("PASTELES DE CHOCOLATE", productQuery("pastel de chocolate"))).toBe(
      true,
    );
  });

  it("matches any dessert alternative for a category query", () => {
    const query = productQuery("postres");

    expect(
      matchesProductQuery(
        "Repostería La Dulce · Carlota Tamaño Individual · Chocoflan · Pay de Elote · Pastel de chocolate",
        query,
      ),
    ).toBe(true);
    expect(matchesProductQuery("Pollos Camperos El Gordo · Flan Napolitano", query)).toBe(true);
    expect(
      matchesProductQuery(
        "Tacos El Profe · Bistec · Barbacoa · Pastor · Chorizo · Volcanes",
        query,
      ),
    ).toBe(false);
  });

  it("combines category and specific terms", () => {
    const query = productQuery("postres de chocolate");

    expect(matchesProductQuery("Pastel de chocolate", query)).toBe(true);
    expect(matchesProductQuery("Flan Napolitano", query)).toBe(false);
  });

  it("returns false without a product query", () => {
    expect(matchesProductQuery("Tacos de bistek", productQuery("hola"))).toBe(false);
  });
});
