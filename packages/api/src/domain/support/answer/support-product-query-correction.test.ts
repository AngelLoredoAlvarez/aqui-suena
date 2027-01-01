import {
  correctProductQuery,
  mapProductQueryTerms,
  productQueryTerms,
} from "@aqui-suena/api/domain/support/answer/support-product-query-correction";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  buildSupportVocabulary,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it } from "vitest";

const VOCABULARY: SupportVocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Chocolate caliente"],
  categoryNames: ["postres"],
  businessNames: [],
});

const EMPTY_VOCABULARY: SupportVocabulary = { terms: new Set(), businessNames: [] };

describe("productQueryTerms", () => {
  it("collects the query terms and every segment term without duplicates", () => {
    const query: ProductQuery = {
      terms: ["pastel", "chocolate"],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [] },
        { terms: ["flan", "chocolate"], categories: [] },
      ],
    };

    expect(productQueryTerms(query)).toEqual(["pastel", "chocolate", "flan"]);
  });

  it("returns only the top-level terms when there are no segments", () => {
    expect(productQueryTerms({ terms: ["pastel"], categories: [] })).toEqual(["pastel"]);
  });
});

describe("mapProductQueryTerms", () => {
  it("maps terms and segment terms while removing duplicates", () => {
    const query: ProductQuery = {
      terms: ["pastel", "pastel"],
      categories: [],
      segments: [{ terms: ["pastel", "flan"], categories: [] }],
    };

    const mapped = mapProductQueryTerms(query, (term) => (term === "pastel" ? "tarta" : term));

    expect(mapped).toEqual({
      terms: ["tarta"],
      categories: [],
      segments: [{ terms: ["tarta", "flan"], categories: [] }],
    });
  });

  it("leaves the segments field absent when the query has none", () => {
    const mapped = mapProductQueryTerms(
      { terms: ["pastel"], categories: [] },
      (term) => `${term}s`,
    );

    expect(mapped).toEqual({ terms: ["pastels"], categories: [] });
    expect("segments" in mapped).toBe(false);
  });
});

describe("correctProductQuery", () => {
  it("returns the same query when the vocabulary is empty", () => {
    const query: ProductQuery = { terms: ["hamburgueza"], categories: [] };

    expect(correctProductQuery(query, EMPTY_VOCABULARY)).toBe(query);
  });

  it("corrects typos in the top-level terms", () => {
    const corrected = correctProductQuery(
      { terms: ["hamburgueza", "postre"], categories: [] },
      VOCABULARY,
    );

    expect(corrected.terms).toEqual(["hamburguesa", "postre"]);
  });

  it("corrects typos inside the segments too", () => {
    const query: ProductQuery = {
      terms: ["hamburgueza"],
      categories: [],
      segments: [{ terms: ["hamburgueza", "postre"], categories: [] }],
    };

    const corrected = correctProductQuery(query, VOCABULARY);

    expect(corrected.segments).toEqual([{ terms: ["hamburguesa", "postre"], categories: [] }]);
  });

  it("keeps terms that are already known", () => {
    const query: ProductQuery = { terms: ["hamburguesa"], categories: [] };

    expect(correctProductQuery(query, VOCABULARY).terms).toEqual(["hamburguesa"]);
  });
});
