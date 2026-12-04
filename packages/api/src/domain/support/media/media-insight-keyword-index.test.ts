import {
  DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT,
  MAX_MEDIA_INSIGHT_KEYWORD_LIMIT,
  MAX_MEDIA_INSIGHT_KEYWORD_TERMS,
  mediaInsightKeywordExpression,
  mediaInsightKeywordLimit,
  mediaInsightSearchTerms,
} from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import { describe, expect, it } from "vitest";

describe("mediaInsightSearchTerms", () => {
  it("normalizes and deduplicates terms without capping the vocabulary", () => {
    expect(mediaInsightSearchTerms("Tacos TACOS al pastor")).toEqual(["tacos", "al", "pastor"]);
  });
});

describe("mediaInsightKeywordExpression", () => {
  it("quotes every token and joins candidates with OR", () => {
    expect(mediaInsightKeywordExpression("tacos al pastor")).toBe('"tacos" OR "al" OR "pastor"');
  });

  it("removes FTS5 syntax so user input cannot break the query", () => {
    expect(mediaInsightKeywordExpression('taco "pastor" -al * OR (piña)')).toBe(
      '"taco" OR "pastor" OR "al" OR "or" OR "piña"',
    );
  });

  it("keeps accented and alphanumeric tokens intact", () => {
    expect(mediaInsightKeywordExpression("Piñata 2x1")).toBe('"piñata" OR "2x1"');
  });

  it("drops repeated tokens", () => {
    expect(mediaInsightKeywordExpression("tacos tacos TACOS")).toBe('"tacos"');
  });

  it("returns null when there is nothing to search", () => {
    expect(mediaInsightKeywordExpression("")).toBeNull();
    expect(mediaInsightKeywordExpression("   ")).toBeNull();
    expect(mediaInsightKeywordExpression("¿? ¡! -- **")).toBeNull();
  });

  it("bounds the number of terms sent to FTS5", () => {
    const text = Array.from({ length: MAX_MEDIA_INSIGHT_KEYWORD_TERMS + 4 }, (_, index) => {
      return `word${index}`;
    }).join(" ");

    expect(mediaInsightKeywordExpression(text)?.split(" OR ")).toHaveLength(
      MAX_MEDIA_INSIGHT_KEYWORD_TERMS,
    );
  });
});

describe("mediaInsightKeywordLimit", () => {
  it("defaults an omitted limit", () => {
    expect(mediaInsightKeywordLimit(undefined)).toBe(DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT);
  });

  it("clamps a limit above the maximum", () => {
    expect(mediaInsightKeywordLimit(MAX_MEDIA_INSIGHT_KEYWORD_LIMIT + 1)).toBe(
      MAX_MEDIA_INSIGHT_KEYWORD_LIMIT,
    );
  });

  it("falls back to the default for non-positive or invalid values", () => {
    expect(mediaInsightKeywordLimit(0)).toBe(DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT);
    expect(mediaInsightKeywordLimit(-5)).toBe(DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT);
    expect(mediaInsightKeywordLimit(Number.NaN)).toBe(DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT);
  });

  it("keeps a valid limit", () => {
    expect(mediaInsightKeywordLimit(7)).toBe(7);
  });
});
