import { DEFAULT_PRODUCT_CATEGORY_GROUPS } from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import { MAX_PRODUCT_QUERY_TERMS } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { parseProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-segments";
import { describe, expect, it } from "vitest";

const GROUPS = DEFAULT_PRODUCT_CATEGORY_GROUPS;

describe("parseProductQuery", () => {
  it("returns an empty query for an empty message", () => {
    expect(parseProductQuery("", GROUPS)).toEqual({
      terms: [],
      categories: [],
      displayTerms: [],
    });
  });

  it("keeps the display phrase of a single segment", () => {
    const query = parseProductQuery("pastel de chocolate", GROUPS);

    expect(query).toEqual({
      terms: ["pastel", "chocolate"],
      categories: [],
      displayTerms: ["pastel", "chocolate"],
      displayPhrase: "pastel de chocolate",
    });
  });

  it("splits segments on connectors and punctuation", () => {
    const query = parseProductQuery("pastel con chocolate", GROUPS);

    expect(query.terms).toEqual(["pastel", "chocolate"]);
    expect(query.segments).toEqual([
      { terms: ["pastel"], categories: [], displayTerms: ["pastel"], displayPhrase: "pastel" },
      {
        terms: ["chocolate"],
        categories: [],
        displayTerms: ["chocolate"],
        displayPhrase: "chocolate",
      },
    ]);
    expect(query.displayPhrase).toBeUndefined();

    expect(parseProductQuery("taco, mole y sope", GROUPS).segments).toHaveLength(3);
    expect(parseProductQuery("taco + mole / sope", GROUPS).segments).toHaveLength(3);
  });

  it("detects product categories and their labels", () => {
    const query = parseProductQuery("postres", GROUPS);

    expect(query.terms).toEqual([]);
    expect(query.categories).toEqual([
      {
        name: "dessert",
        alternatives: expect.arrayContaining(["pastel", "flan"]),
        labels: { es: "postres", en: "desserts" },
      },
    ]);
  });

  it("keeps a category alongside the requested terms", () => {
    const query = parseProductQuery("postres de chocolate", GROUPS);

    expect(query.categories.map((category) => category.name)).toEqual(["dessert"]);
    expect(query.terms).toEqual(["chocolate"]);
  });

  it("drops stopwords, listing terms, digits and single letters", () => {
    expect(parseProductQuery("dame la lista de negocios que vendan tacos", GROUPS)).toMatchObject({
      terms: ["taco"],
      categories: [],
    });

    expect(parseProductQuery("taco 2 x", GROUPS).terms).toEqual(["taco"]);
  });

  it("drops generic terms unless they sit next to a specific term", () => {
    expect(parseProductQuery("antojo de taco", GROUPS).terms).toEqual(["taco"]);
    expect(parseProductQuery("antojo taco", GROUPS).terms).toEqual(["antojo", "taco"]);
  });

  it("ignores tokens outside the allowed indexes", () => {
    expect(
      parseProductQuery("taco mole", GROUPS, { allowedTokenIndexes: new Set([1]) }).terms,
    ).toEqual(["mole"]);
  });

  it("dedupes repeated terms and collapses leading-letter variants into the longer term", () => {
    expect(parseProductQuery("taco taco", GROUPS).terms).toEqual(["taco"]);
    expect(parseProductQuery("amburguesa hamburguesa", GROUPS).terms).toEqual(["hamburguesa"]);
  });

  it("stops collecting terms at the shared maximum", () => {
    const query = parseProductQuery(
      "taco mole pozole birria menudo tlacoyo sope gordita con tamal",
      GROUPS,
    );

    expect(query.terms).toHaveLength(MAX_PRODUCT_QUERY_TERMS);
    expect(query.terms).not.toContain("tamal");
    expect(query.segments).toBeUndefined();
  });

  it("ignores segments that carry no product information", () => {
    expect(parseProductQuery("hola buenas dame", GROUPS)).toEqual({
      terms: [],
      categories: [],
      displayTerms: [],
    });
  });
});
