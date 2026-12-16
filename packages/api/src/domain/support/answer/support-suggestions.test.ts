import {
  buildSupportSuggestions,
  MAX_SUPPORT_SUGGESTION_LABEL_LENGTH,
  MAX_SUPPORT_SUGGESTION_QUERY_LENGTH,
  MAX_SUPPORT_SUGGESTIONS,
  SUPPORT_SUGGESTION_STRINGS,
} from "@aqui-suena/api/domain/support/answer/support-suggestions";
import { buildSupportVocabulary } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import { describe, expect, it } from "vitest";

const vocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Hot cakes", "Café americano", "Pastel de chocolate"],
  categoryNames: ["postres", "desserts"],
  businessNames: ["Tacos El Profe"],
});

describe("buildSupportSuggestions", () => {
  it("builds a localized corrected-query suggestion preserving the original intent", () => {
    expect(
      buildSupportSuggestions({
        message: "hoy quiero cenar hamburguezas",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "hamburguesa"?',
        query: "hoy quiero cenar hamburguesa",
      },
    ]);

    expect(
      buildSupportSuggestions({
        message: "which businesses sell hotkek",
        locale: "en",
        vocabulary,
      }),
    ).toEqual([
      {
        kind: "corrected_query",
        label: 'Did you mean "hotcakes"?',
        query: "which businesses sell hotcakes",
      },
    ]);
  });

  it("returns no suggestions when no known term is close to the query", () => {
    expect(
      buildSupportSuggestions({
        message: "quiero cenar sushi",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([]);
  });

  it("suggests nearest known product terms in deterministic order", () => {
    const ambiguous = buildSupportVocabulary({
      productNames: ["Casa", "Caso"],
      categoryNames: [],
      businessNames: [],
    });

    const first = buildSupportSuggestions({
      message: "case",
      locale: "es",
      vocabulary: ambiguous,
    });

    expect(first).toEqual([
      { kind: "product", label: "Buscar casa", query: "casa" },
      { kind: "product", label: "Buscar caso", query: "caso" },
    ]);
    expect(
      buildSupportSuggestions({
        message: "case",
        locale: "es",
        vocabulary: ambiguous,
      }),
    ).toEqual(first);
    expect(
      buildSupportSuggestions({
        message: "case",
        locale: "en",
        vocabulary: ambiguous,
      }),
    ).toEqual([
      { kind: "product", label: "Search casa", query: "casa" },
      { kind: "product", label: "Search caso", query: "caso" },
    ]);
  });

  it("suggests a known query term when a multi-word product query misses", () => {
    expect(
      buildSupportSuggestions({
        message: "quiero una torta de milanesa",
        locale: "es",
        vocabulary: buildSupportVocabulary({
          productNames: ["Milanesa napolitana"],
          categoryNames: [],
          businessNames: [],
        }),
      }),
    ).toEqual([{ kind: "product", label: "Buscar milanesa", query: "milanesa" }]);
  });

  it("suggests localized category terms from the product groups", () => {
    expect(
      buildSupportSuggestions({
        message: "postres de chocolate",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([{ kind: "category", label: "Buscar postres", query: "postres" }]);
    expect(
      buildSupportSuggestions({
        message: "desserts of chocolate",
        locale: "en",
        vocabulary,
      }),
    ).toEqual([{ kind: "category", label: "Search desserts", query: "desserts" }]);
  });

  it("does not repeat a suggestion identical to the current product query", () => {
    expect(
      buildSupportSuggestions({
        message: "postres",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([]);
  });

  it("does not split a known split product name into individual term suggestions", () => {
    expect(
      buildSupportSuggestions({
        message: "hot cakes",
        locale: "en",
        vocabulary: buildSupportVocabulary({
          productNames: ["Hot cakes"],
          categoryNames: [],
          businessNames: [],
        }),
      }),
    ).toEqual([]);
  });

  it("includes matched candidates before vocabulary neighbors and deduplicates them", () => {
    const suggestions = buildSupportSuggestions({
      message: "quiero algo dulce",
      locale: "en",
      vocabulary: buildSupportVocabulary({
        productNames: [],
        categoryNames: [],
        businessNames: [],
      }),
      candidates: [
        { kind: "product", label: "Pastel de chocolate" },
        { kind: "product", label: "Pastel de chocolate" },
        { kind: "category", label: "Desserts" },
        { kind: "product", label: "pastel de chocolate" },
      ],
    });

    expect(suggestions).toEqual([
      { kind: "product", label: "Search Pastel de chocolate", query: "pastel de chocolate" },
      { kind: "category", label: "Search Desserts", query: "desserts" },
    ]);
  });

  it("bounds the suggestion count and label and query lengths", () => {
    const suggestions = buildSupportSuggestions({
      message: "quiero algo dulce",
      locale: "es",
      vocabulary: buildSupportVocabulary({
        productNames: [],
        categoryNames: [],
        businessNames: [],
      }),
      candidates: [
        { kind: "product", label: "x".repeat(200), query: "pastel" },
        { kind: "product", label: "uno", query: "uno" },
        { kind: "product", label: "dos", query: "dos" },
        { kind: "product", label: "tres", query: "tres" },
        { kind: "product", label: "cuatro", query: "cuatro" },
        { kind: "product", label: "largo", query: "a".repeat(200) },
      ],
    });

    expect(suggestions).toHaveLength(MAX_SUPPORT_SUGGESTIONS);
    expect(suggestions[0]).toEqual({
      kind: "product",
      label: expect.stringMatching(/^Buscar /u),
      query: "pastel",
    });
    expect(suggestions[0]?.label.length).toBe(MAX_SUPPORT_SUGGESTION_LABEL_LENGTH);
    expect(suggestions.map((suggestion) => suggestion.query)).not.toContain("a".repeat(200));

    for (const suggestion of suggestions) {
      expect(suggestion.label.length).toBeGreaterThan(0);
      expect(suggestion.label.length).toBeLessThanOrEqual(MAX_SUPPORT_SUGGESTION_LABEL_LENGTH);
      expect(suggestion.query.length).toBeGreaterThan(0);
      expect(suggestion.query.length).toBeLessThanOrEqual(MAX_SUPPORT_SUGGESTION_QUERY_LENGTH);
    }
  });

  it("suggests a directory classification correction from the shared lexicon", () => {
    expect(
      buildSupportSuggestions({
        message: "ploremos",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "plomeros"?',
        query: "plomeros",
      },
    ]);

    expect(
      buildSupportSuggestions({
        message: "dame la lista de ploremos que esten abiertos",
        locale: "es",
        vocabulary,
      }),
    ).toEqual([
      {
        kind: "corrected_query",
        label: '¿Quisiste decir "plomeros"?',
        query: "dame la lista de plomeros que esten abiertos",
      },
    ]);
  });

  it("exposes localized strings for both locales", () => {
    expect(SUPPORT_SUGGESTION_STRINGS.es.correctedQuery("hotcakes")).toBe(
      '¿Quisiste decir "hotcakes"?',
    );
    expect(SUPPORT_SUGGESTION_STRINGS.en.correctedQuery("hotcakes")).toBe(
      'Did you mean "hotcakes"?',
    );
    expect(SUPPORT_SUGGESTION_STRINGS.es.search("postres")).toBe("Buscar postres");
    expect(SUPPORT_SUGGESTION_STRINGS.en.search("desserts")).toBe("Search desserts");
  });
});
