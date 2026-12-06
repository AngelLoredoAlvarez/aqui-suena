import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import {
  HIGHLIGHTED_PLAN_LIMITS,
  planPriority,
  selectHighlightedMatches,
} from "@aqui-suena/api/domain/support/answer/plan-priority";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import { describe, expect, it } from "vitest";

function match(
  mediaId: string,
  planId: PlanId,
  score: number,
  overrides: Partial<MediaInsightRetrievalMatch> = {},
): MediaInsightRetrievalMatch {
  return {
    mediaId,
    businessId: `biz-${mediaId}`,
    accountId: `acc-${mediaId}`,
    kind: "flyer",
    category: "food" as BusinessCategory,
    planId,
    document: "evidence",
    ocrText: null,
    caption: null,
    score,
    ...overrides,
  };
}

describe("planPriority", () => {
  it("maps the plan tiers to their entitlement priority", () => {
    expect(planPriority("community")).toBe(0);
    expect(planPriority("trades")).toBe(10);
    expect(planPriority("commerce")).toBe(20);
  });
});

describe("selectHighlightedMatches", () => {
  it("keeps only paid businesses in the same category that were not cited", () => {
    const cited = new Set(["biz-med-cited"]);

    const matches = [
      match("med-c", "commerce", 0.9, { businessId: "biz-commerce" }),
      match("med-t", "trades", 0.8, { businessId: "biz-trades" }),
      match("med-community", "community", 0.95, { businessId: "biz-community" }),
      match("med-cited", "commerce", 0.99, { businessId: "biz-med-cited" }),
      match("med-category", "commerce", 0.99, { category: "trades", businessId: "biz-other" }),
    ];

    const selected = selectHighlightedMatches(matches, {
      categories: new Set(["food"]),
      citedBusinessIds: cited,
    });

    expect(selected.map((entry) => entry.businessId)).toEqual(["biz-commerce", "biz-trades"]);
  });

  it("orders commerce before trades and caps each plan", () => {
    const matches = [
      match("med-t1", "trades", 0.9, { businessId: "biz-t1" }),
      match("med-c1", "commerce", 0.5, { businessId: "biz-c1" }),
      match("med-c2", "commerce", 0.7, { businessId: "biz-c2" }),
      match("med-c3", "commerce", 0.8, { businessId: "biz-c3" }),
      match("med-t2", "trades", 0.6, { businessId: "biz-t2" }),
    ];

    const selected = selectHighlightedMatches(matches, {
      categories: new Set(["food"]),
      citedBusinessIds: new Set(),
    });

    expect(selected.map((entry) => entry.businessId)).toEqual(["biz-c3", "biz-c2", "biz-t1"]);
    expect(HIGHLIGHTED_PLAN_LIMITS).toEqual({ commerce: 2, trades: 1 });
  });

  it("keeps one match per business", () => {
    const matches = [
      match("med-c1", "commerce", 0.9, { businessId: "biz-commerce" }),
      match("med-c2", "commerce", 0.8, { businessId: "biz-commerce" }),
    ];

    const selected = selectHighlightedMatches(matches, {
      categories: new Set(["food"]),
      citedBusinessIds: new Set(),
    });

    expect(selected.map((entry) => entry.mediaId)).toEqual(["med-c1"]);
  });

  it("returns nothing when the main answer has no evidence category", () => {
    const matches = [match("med-c", "commerce", 0.9)];

    expect(
      selectHighlightedMatches(matches, {
        categories: new Set(),
        citedBusinessIds: new Set(),
      }),
    ).toEqual([]);
  });

  it("breaks ties by score and media id", () => {
    const matches = [
      match("med-b", "commerce", 0.7, { businessId: "biz-b" }),
      match("med-a", "commerce", 0.7, { businessId: "biz-a" }),
      match("med-c", "commerce", 0.9, { businessId: "biz-c" }),
    ];

    const selected = selectHighlightedMatches(matches, {
      categories: new Set(["food"]),
      citedBusinessIds: new Set(),
    });

    expect(selected.map((entry) => entry.mediaId)).toEqual(["med-c", "med-a"]);
  });

  it("limits selection to eligible businesses when product matching is active", () => {
    const matches = [
      match("med-c", "commerce", 0.9, { businessId: "biz-commerce" }),
      match("med-pizza", "commerce", 0.8, { businessId: "biz-pizza" }),
      match("med-t", "trades", 0.7, { businessId: "biz-trades" }),
    ];

    const selected = selectHighlightedMatches(matches, {
      categories: new Set(["food"]),
      citedBusinessIds: new Set(),
      eligibleBusinessIds: new Set(["biz-commerce", "biz-trades"]),
    });

    expect(selected.map((entry) => entry.businessId)).toEqual(["biz-commerce", "biz-trades"]);
  });
});
