import {
  buildSupportVocabulary,
  buildSupportVocabularyEntries,
  correctTermWithVocabulary,
  fuzzyTokenMatch,
  isKnownVocabularyTerm,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it } from "vitest";

describe("fuzzyTokenMatch", () => {
  it("matches common product spelling errors", () => {
    expect(fuzzyTokenMatch("hamburgueza", "hamburguesa")).toBe(true);
    expect(fuzzyTokenMatch("hotkek", "hotcakes")).toBe(true);
    expect(fuzzyTokenMatch("monchys", "monchis")).toBe(true);
  });

  it("matches Spanish phonetic equivalents", () => {
    expect(fuzzyTokenMatch("milaneza", "milanesa")).toBe(true);
    expect(fuzzyTokenMatch("bistec", "bistek")).toBe(true);
  });

  it("tolerates a missing leading letter for long tokens", () => {
    expect(fuzzyTokenMatch("amburguesa", "hamburguesa")).toBe(true);
    expect(fuzzyTokenMatch("amburguesas", "hamburguesas")).toBe(true);
    expect(fuzzyTokenMatch("ola", "hola")).toBe(false);
  });

  it("matches conservative four-character equivalents", () => {
    expect(fuzzyTokenMatch("tako", "taco")).toBe(true);
    expect(fuzzyTokenMatch("kafe", "cafe")).toBe(true);
    expect(fuzzyTokenMatch("pisa", "piza")).toBe(true);
  });

  it("matches conservative letter transpositions and reorderings", () => {
    expect(fuzzyTokenMatch("ploremos", "plomeros")).toBe(true);
    expect(fuzzyTokenMatch("plormeos", "plomeros")).toBe(true);
    expect(fuzzyTokenMatch("plomerps", "plomeros")).toBe(true);
    expect(fuzzyTokenMatch("plomros", "plomeros")).toBe(true);
    expect(fuzzyTokenMatch("carpentres", "carpenters")).toBe(true);
  });

  it("never matches very short or unrelated tokens", () => {
    expect(fuzzyTokenMatch("sala", "salsa")).toBe(false);
    expect(fuzzyTokenMatch("torta", "tosta")).toBe(false);
    expect(fuzzyTokenMatch("pizza", "piza")).toBe(false);
    expect(fuzzyTokenMatch("taco", "pasta")).toBe(false);
    expect(fuzzyTokenMatch("hola", "ola")).toBe(false);
  });
});

describe("support vocabulary", () => {
  const vocabulary: SupportVocabulary = buildSupportVocabulary({
    productNames: ["Hamburguesa clásica", "Hot cakes", "Café americano"],
    categoryNames: ["postres"],
    businessNames: ["Monchis Food"],
  });

  it("indexes product, category and business terms", () => {
    expect(isKnownVocabularyTerm("hamburguesa", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("hamburguesas", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("hotcakes", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("postre", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("monchis", vocabulary)).toBe(true);
    expect(isKnownVocabularyTerm("Monchis Food", vocabulary)).toBe(true);
  });

  it("does not index unrelated terms", () => {
    expect(isKnownVocabularyTerm("fideos", vocabulary)).toBe(false);
    expect(isKnownVocabularyTerm("sushi", vocabulary)).toBe(false);
  });

  it("corrects a typo to the closest known surface term", () => {
    expect(correctTermWithVocabulary("hamburgueza", vocabulary)).toBe("hamburguesa");
    expect(correctTermWithVocabulary("hotkek", vocabulary)).toBe("hotcakes");
    expect(correctTermWithVocabulary("monchys", vocabulary)).toBe("monchis");
    expect(correctTermWithVocabulary("kafe", vocabulary)).toBe("cafe");
  });

  it("keeps terms that are already known", () => {
    expect(correctTermWithVocabulary("hamburguesa", vocabulary)).toBeNull();
    expect(correctTermWithVocabulary("hotcakes", vocabulary)).toBeNull();
  });

  it("does not correct short or unrelated terms", () => {
    expect(correctTermWithVocabulary("sala", vocabulary)).toBeNull();
    expect(correctTermWithVocabulary("pizza", vocabulary)).toBeNull();
    expect(correctTermWithVocabulary("fideos", vocabulary)).toBeNull();
  });

  it("applies learned variants only when the canonical term is still visible", () => {
    const withChocolate = buildSupportVocabulary({
      productNames: ["Chocolate", "Hamburguesa clásica"],
      categoryNames: [],
      businessNames: [],
    });

    const learned = {
      ...withChocolate,
      variants: new Map([
        ["cocoa", "chocolate"],
        ["tortilla", "focaccia"],
      ]),
    };

    expect(correctTermWithVocabulary("cocoa", learned)).toBe("chocolate");
    expect(correctTermWithVocabulary("tortilla", learned)).toBeNull();
    expect(correctTermWithVocabulary("Cocoa", learned)).toBe("chocolate");
  });

  it("shares the directory classification lexicon with typo correction", () => {
    const shared = buildSupportVocabulary({
      productNames: ["Hamburguesa clásica"],
      categoryNames: [],
      businessNames: [],
    });

    expect(isKnownVocabularyTerm("plomeros", shared)).toBe(true);
    expect(isKnownVocabularyTerm("electricistas", shared)).toBe(true);
    expect(correctTermWithVocabulary("ploremos", shared)).toBe("plomeros");
    expect(correctTermWithVocabulary("electricidtas", shared)).toBe("electricistas");
    expect(correctTermWithVocabulary("carpineteros", shared)).toBe("carpinteros");
  });

  it("indexes product and service descriptions with phonetic metadata", () => {
    const input = {
      productNames: ["Especial de la casa"],
      productDescriptions: ["Sushi fresco"],
      serviceNames: ["Corte de cabello"],
      serviceDescriptions: ["Incluye barba"],
      categoryNames: ["food"],
      businessNames: ["Sushi Go"],
    };

    const withDescriptions = buildSupportVocabulary(input);

    expect(isKnownVocabularyTerm("sushi", withDescriptions)).toBe(true);
    expect(isKnownVocabularyTerm("fresco", withDescriptions)).toBe(true);
    expect(isKnownVocabularyTerm("cabello", withDescriptions)).toBe(true);
    expect(isKnownVocabularyTerm("barba", withDescriptions)).toBe(true);

    const entries = buildSupportVocabularyEntries(input);

    expect(entries.find((entry) => entry.term === "sushi")).toMatchObject({
      term: "sushi",
      phonetic: "sushi",
      phoneticPrefix: "sus",
      phoneticTail: "ushi",
    });
  });
});
