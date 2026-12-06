import {
  isSpecificProductQuery,
  matchesProductTerms,
  productQueryTerms,
} from "@aqui-suena/api/domain/support/answer/support-product-query";
import { describe, expect, it } from "vitest";

describe("productQueryTerms", () => {
  it("removes list and sell wording", () => {
    expect(productQueryTerms("dame la lista de negocios que vendan tacos")).toEqual(["taco"]);
  });

  it("keeps the full product phrase", () => {
    expect(productQueryTerms("¿Dónde hay tacos de bistek?")).toEqual(["taco", "bistek"]);
  });

  it("folds accents and plural forms", () => {
    expect(productQueryTerms("¿Cuánto cuestan los pasteles de chocolate?")).toEqual([
      "pastel",
      "chocolate",
    ]);
  });

  it("deduplicates singular and plural forms", () => {
    expect(productQueryTerms("taco tacos")).toEqual(["taco"]);
  });

  it("ignores generic category words", () => {
    expect(productQueryTerms("¿Dónde hay comida?")).toEqual([]);
    expect(productQueryTerms("postres")).toEqual([]);
  });

  it("ignores messages without product content", () => {
    expect(productQueryTerms("hola")).toEqual([]);
    expect(productQueryTerms("¿Dónde hay negocios abiertos?")).toEqual([]);
  });
});

describe("isSpecificProductQuery", () => {
  it("detects list questions about a product", () => {
    expect(isSpecificProductQuery("dame la lista de negocios que vendan tacos")).toBe(true);
    expect(isSpecificProductQuery("negocios con tacos")).toBe(true);
    expect(isSpecificProductQuery("lista de tacos")).toBe(true);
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

describe("matchesProductTerms", () => {
  it("requires every product term", () => {
    expect(matchesProductTerms("Tacos de bistek con salsa", ["taco", "bistek"])).toBe(true);
    expect(matchesProductTerms("Taco de pastor", ["taco", "bistek"])).toBe(false);
  });

  it("matches singular queries against plural catalog names", () => {
    expect(matchesProductTerms("Tacos dorados", ["taco"])).toBe(true);
    expect(matchesProductTerms("Galletas de nuez", ["galleta", "nuez"])).toBe(true);
  });

  it("folds accents and case", () => {
    expect(matchesProductTerms("PASTELES DE CHOCOLATE", ["pastel", "chocolate"])).toBe(true);
  });

  it("returns false without product terms", () => {
    expect(matchesProductTerms("Tacos de bistek", [])).toBe(false);
  });
});
