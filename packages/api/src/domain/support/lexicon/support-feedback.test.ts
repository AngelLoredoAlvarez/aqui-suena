import type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import { buildSupportVocabulary } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  DEFAULT_SUPPORT_FEEDBACK_POLICY,
  deriveSupportFeedbackObservations,
} from "@aqui-suena/api/domain/support/lexicon/support-feedback";
import { describe, expect, it } from "vitest";

const vocabulary = buildSupportVocabulary({
  productNames: ["Hamburguesa clásica", "Hot cakes", "Pastel de chocolate"],
  categoryNames: ["postres"],
  businessNames: ["Tacos El Profe"],
});

function suggestion(
  kind: SupportSuggestion["kind"],
  label: string,
  query: string,
): SupportSuggestion {
  return { kind, label, query };
}

describe("deriveSupportFeedbackObservations", () => {
  it("derives changed term pairs from a corrected-query suggestion", () => {
    const observations = deriveSupportFeedbackObservations({
      message: "hoy quiero cenar hamburguezas",
      suggestions: [
        suggestion(
          "corrected_query",
          '¿Quisiste decir "hamburguesa"?',
          "hoy quiero cenar hamburguesa",
        ),
      ],
      vocabulary,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations).toEqual({
      pairs: [{ variant: "hamburguezas", canonical: "hamburguesa" }],
      offers: [
        {
          variant: "hamburguezas",
          canonical: "hamburguesa",
          query: "hoy quiero cenar hamburguesa",
        },
      ],
    });
  });

  it("normalizes chat variants and accents before pairing terms", () => {
    const observations = deriveSupportFeedbackObservations({
      message: "k vende pastel de chocolatte",
      suggestions: [suggestion("corrected_query", "Sugerencia", "que vende pastel de chocolate")],
      vocabulary,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations.pairs).toEqual([{ variant: "chocolatte", canonical: "chocolate" }]);
  });

  it("rejects pairs whose canonical term is not in the visible vocabulary", () => {
    const withoutChocolate = buildSupportVocabulary({
      productNames: ["Hamburguesa clásica"],
      categoryNames: [],
      businessNames: [],
    });

    const observations = deriveSupportFeedbackObservations({
      message: "quiero una hamburgueza con chocolatte",
      suggestions: [
        suggestion("corrected_query", "Sugerencia", "quiero una hamburguesa con chocolate"),
      ],
      vocabulary: withoutChocolate,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations.pairs).toEqual([{ variant: "hamburgueza", canonical: "hamburguesa" }]);
  });

  it("does not learn mappings that replace an already known catalog term", () => {
    const observations = deriveSupportFeedbackObservations({
      message: "quiero hotcakes",
      suggestions: [suggestion("product", "Buscar hot cakes", "hotcakes")],
      vocabulary,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations).toEqual({ pairs: [], offers: [] });
  });

  it("pairs a single-token product suggestion with the only unknown source term", () => {
    const observations = deriveSupportFeedbackObservations({
      message: "quiero chocolatte",
      suggestions: [suggestion("product", "Buscar chocolate", "chocolate")],
      vocabulary,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations.pairs).toEqual([{ variant: "chocolatte", canonical: "chocolate" }]);
    expect(observations.offers).toEqual([
      { variant: "chocolatte", canonical: "chocolate", query: "chocolate" },
    ]);
  });

  it("deduplicates repeated pairs and bounds the feedback written per turn", () => {
    const terms = Array.from({ length: 10 }, (_, index) => `term${index}`);

    const wideVocabulary = buildSupportVocabulary({
      productNames: [terms.join(" ")],
      categoryNames: [],
      businessNames: [],
    });

    const message = terms.map((_, index) => `var${index}`).join(" ");

    const observations = deriveSupportFeedbackObservations({
      message,
      suggestions: [
        suggestion("corrected_query", "Sugerencia", terms.join(" ")),
        suggestion("corrected_query", "Repetida", terms.join(" ")),
      ],
      vocabulary: wideVocabulary,
      policy: DEFAULT_SUPPORT_FEEDBACK_POLICY,
    });

    expect(observations.pairs).toHaveLength(DEFAULT_SUPPORT_FEEDBACK_POLICY.maxPairsPerTurn);
    expect(observations.offers).toHaveLength(DEFAULT_SUPPORT_FEEDBACK_POLICY.maxPairsPerTurn);
    expect(
      new Set(observations.pairs.map((pair) => `${pair.variant}:${pair.canonical}`)).size,
    ).toBe(observations.pairs.length);
  });
});
