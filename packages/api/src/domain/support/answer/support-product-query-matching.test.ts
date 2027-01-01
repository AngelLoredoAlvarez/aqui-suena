import {
  matchesProductQuery,
  productQuerySegments,
  selectProductsByBusinessQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import type {
  ProductQuery,
  ProductQueryCategory,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { describe, expect, it } from "vitest";

const DESSERT: ProductQueryCategory = {
  name: "dessert",
  alternatives: ["pastel", "flan"],
  labels: { es: "postres", en: "desserts" },
};

const TACOS: ProductQuery = { terms: ["taco"], categories: [] };

describe("productQuerySegments", () => {
  it("returns the query itself when it carries no segments", () => {
    expect(productQuerySegments(TACOS)).toEqual([TACOS]);
    expect(productQuerySegments({ ...TACOS, segments: [] })).toEqual([{ ...TACOS, segments: [] }]);
  });

  it("returns the declared segments when they exist", () => {
    const segments = [
      { terms: ["taco"], categories: [] },
      { terms: ["pastor"], categories: [] },
    ];

    expect(productQuerySegments({ ...TACOS, segments })).toBe(segments);
  });
});

describe("matchesProductQuery", () => {
  it("matches a product whose head contains the requested term", () => {
    expect(matchesProductQuery("Taco al pastor", TACOS)).toBe(true);
    expect(matchesProductQuery("Tacos de bistek", TACOS)).toBe(true);
  });

  it("ignores words that only appear after a complement marker", () => {
    expect(
      matchesProductQuery("Pastel de chocolate", { terms: ["chocolate"], categories: [] }),
    ).toBe(false);
  });

  it("matches the primary topic across phrases", () => {
    expect(
      matchesProductQuery("Café americano\nPastel tres leches", {
        terms: ["pastel"],
        categories: [],
      }),
    ).toBe(true);
    expect(
      matchesProductQuery("Café americano · Pastel tres leches", {
        terms: ["pastel"],
        categories: [],
      }),
    ).toBe(true);
    expect(
      matchesProductQuery("Café americano | Pastel tres leches", {
        terms: ["pastel"],
        categories: [],
      }),
    ).toBe(true);
  });

  it("matches a category alternative", () => {
    const query: ProductQuery = { terms: [], categories: [DESSERT] };

    expect(matchesProductQuery("Pastel de tres leches", query)).toBe(true);
    expect(matchesProductQuery("Taco al pastor", query)).toBe(false);
  });

  it("requires both terms and categories to match", () => {
    const query: ProductQuery = { terms: ["tres"], categories: [DESSERT] };

    expect(matchesProductQuery("Pastel de tres leches", query)).toBe(true);
    expect(matchesProductQuery("Pastel de fresa", query)).toBe(false);
  });

  it("matches terms split across joined product words", () => {
    expect(matchesProductQuery("Chocoflan", { terms: ["choco", "flan"], categories: [] })).toBe(
      true,
    );
    expect(matchesProductQuery("Choco flan", { terms: ["chocoflan"], categories: [] })).toBe(true);
  });

  it("requires every segment to match", () => {
    const query: ProductQuery = {
      terms: [],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [] },
        { terms: ["chocolate"], categories: [] },
      ],
    };

    expect(matchesProductQuery("Pastel de chocolate", query)).toBe(true);
    expect(matchesProductQuery("Pastel de fresa", query)).toBe(false);
  });

  it("rejects an empty query", () => {
    expect(matchesProductQuery("Taco al pastor", { terms: [], categories: [] })).toBe(false);
  });
});

describe("selectProductsByBusinessQuery", () => {
  const candidates = [
    { businessId: "biz-1", text: "Pastel de chocolate", value: "pastel-chocolate" },
    { businessId: "biz-1", text: "Pastel de fresa", value: "pastel-fresa" },
    { businessId: "biz-2", text: "Taco al pastor", value: "taco-pastor" },
  ];

  it("returns nothing for a non-positive limit", () => {
    expect(
      selectProductsByBusinessQuery(candidates, { terms: ["pastel"], categories: [] }, 0),
    ).toEqual([]);
  });

  it("groups matching products by business in candidate order", () => {
    const query: ProductQuery = { terms: ["pastel"], categories: [] };

    expect(selectProductsByBusinessQuery(candidates, query, 10)).toEqual([
      "pastel-chocolate",
      "pastel-fresa",
    ]);
  });

  it("stops at the requested limit", () => {
    const query: ProductQuery = { terms: ["pastel"], categories: [] };

    expect(selectProductsByBusinessQuery(candidates, query, 1)).toEqual(["pastel-chocolate"]);
  });

  it("requires every segment to match the same business", () => {
    const query: ProductQuery = {
      terms: [],
      categories: [],
      segments: [
        { terms: ["pastel"], categories: [] },
        { terms: ["chocolate"], categories: [] },
      ],
    };

    const split = [
      { businessId: "biz-1", text: "Pastel de chocolate", value: "pastel-chocolate" },
      { businessId: "biz-2", text: "Pastel de fresa", value: "pastel-fresa" },
    ];

    expect(selectProductsByBusinessQuery(split, query, 10)).toEqual(["pastel-chocolate"]);
  });

  it("skips products whose primary topic does not match", () => {
    expect(
      selectProductsByBusinessQuery(candidates, { terms: ["pastor"], categories: [] }, 10),
    ).toEqual([]);
  });
});
