import { productQueryDisplayLabel } from "@aqui-suena/api/domain/support/answer/support-business-format";
import { normalizeSupportText } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { matchesProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import { buildSupportSuggestions } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import {
  buildSupportVocabulary,
  correctTermWithVocabulary,
  fuzzyTokenMatch,
  isKnownVocabularyTerm,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";
import {
  type SupportTypoCategory,
  type SupportTypoLocale,
  supportTypoCases,
  supportTypoCatalog,
  supportTypoCategoryNames,
  supportTypoCorrectionChecks,
  supportTypoLabelChecks,
  supportTypoSuggestionChecks,
  supportTypoTokenChecks,
} from "@aqui-suena/api/testing/support-typo-corpus";
import { describe, expect, it } from "vitest";

const categories: readonly SupportTypoCategory[] = [
  "missing-letter",
  "extra-letter",
  "substituted-letter",
  "accents",
  "chat-abbreviation",
  "joined-split",
  "full-phrase",
  "negative",
];

const locales: readonly SupportTypoLocale[] = ["es", "en"];

const vocabulary: SupportVocabulary = buildSupportVocabulary({
  productNames: supportTypoCatalog.map((item) => item.productName),
  categoryNames: supportTypoCategoryNames,
  businessNames: supportTypoCatalog.map((item) => item.businessName),
});

function productSearchText(item: (typeof supportTypoCatalog)[number]): string {
  return `${item.productName}\n${item.productDescription}`;
}

function matchingProductIds(message: string): string[] {
  const query = productQuery(normalizeSupportText(message));

  return supportTypoCatalog
    .filter((item) => matchesProductQuery(productSearchText(item), query))
    .map((item) => item.id);
}

describe("support typo corpus", () => {
  it("covers every category, both locales and negative cases", () => {
    for (const category of categories) {
      expect(supportTypoCases.some((entry) => entry.category === category)).toBe(true);
    }

    for (const locale of locales) {
      expect(supportTypoCases.some((entry) => entry.locale === locale)).toBe(true);

      for (const category of categories) {
        if (locale === "en" && category === "chat-abbreviation") {
          continue;
        }

        expect(
          supportTypoCases.some((entry) => entry.locale === locale && entry.category === category),
        ).toBe(true);
      }
    }

    expect(
      supportTypoCases.some(
        (entry) => entry.locale === "es" && entry.category === "chat-abbreviation",
      ),
    ).toBe(true);
    expect(new Set(supportTypoCases.map((entry) => entry.id)).size).toBe(supportTypoCases.length);
    expect(supportTypoCases.some((entry) => entry.expectedProductId === null)).toBe(true);
  });

  it("references only catalog products as positive expectations", () => {
    const catalogIds = new Set(supportTypoCatalog.map((item) => item.id));

    for (const entry of supportTypoCases) {
      if (entry.expectedProductId !== null) {
        expect(catalogIds.has(entry.expectedProductId)).toBe(true);
      }
    }
  });
});

describe("support typo corpus matching", () => {
  for (const entry of supportTypoCases) {
    it(`${entry.locale} ${entry.category}: ${entry.id}`, () => {
      const normalized = normalizeSupportText(entry.message);

      if (entry.expectedNormalized !== undefined) {
        expect(normalized).toBe(entry.expectedNormalized);
      }

      const matches = matchingProductIds(entry.message);

      if (entry.expectedProductId === null) {
        expect(matches).toEqual([]);
        return;
      }

      expect(matches).toEqual([entry.expectedProductId]);
    });
  }
});

describe("support typo fuzzy tokens", () => {
  for (const check of supportTypoTokenChecks) {
    it(`${check.left} ${check.expected ? "matches" : "does not match"} ${check.right}`, () => {
      expect(fuzzyTokenMatch(check.left, check.right)).toBe(check.expected);
    });
  }
});

describe("support typo candidate correction", () => {
  for (const check of supportTypoCorrectionChecks) {
    it(`${check.input} resolves to ${check.expected ?? "no correction"}`, () => {
      expect(correctTermWithVocabulary(check.input, vocabulary)).toBe(check.expected);
    });
  }
});

describe("support typo display labels", () => {
  for (const check of supportTypoLabelChecks) {
    it(`${check.locale} ${check.message} keeps its visible label`, () => {
      const query = productQuery(normalizeSupportText(check.message));

      expect(productQueryDisplayLabel(query, check.locale)).toBe(check.expectedLabel);
    });
  }
});

describe("support typo suggestions", () => {
  for (const check of supportTypoSuggestionChecks) {
    it(`${check.locale}: ${check.id}`, () => {
      expect(
        buildSupportSuggestions({
          message: check.message,
          locale: check.locale,
          vocabulary,
        }),
      ).toEqual(check.expected);
    });
  }

  it("only suggests terms present in the visible vocabulary", () => {
    const categories = new Set(supportTypoCategoryNames);

    for (const check of supportTypoSuggestionChecks) {
      const suggestions = buildSupportSuggestions({
        message: check.message,
        locale: check.locale,
        vocabulary,
      });

      for (const suggestion of suggestions) {
        const query = productQuery(suggestion.query);

        for (const term of query.terms) {
          expect(isKnownVocabularyTerm(term, vocabulary)).toBe(true);
        }

        for (const category of query.categories) {
          expect(categories.has(category.labels?.[check.locale] ?? category.name)).toBe(true);
        }
      }
    }
  });
});
