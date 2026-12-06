import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import { ENTITLEMENTS, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";

export type HighlightedPlanLimits = {
  readonly commerce: number;
  readonly trades: number;
};

export const HIGHLIGHTED_PLAN_LIMITS: HighlightedPlanLimits = {
  commerce: 2,
  trades: 1,
};

export type SelectHighlightedMatchesOptions = {
  readonly categories: ReadonlySet<BusinessCategory>;
  readonly citedBusinessIds: ReadonlySet<string>;
  readonly eligibleBusinessIds?: ReadonlySet<string>;
  readonly limits?: HighlightedPlanLimits;
};

export function planPriority(planId: PlanId): number {
  return ENTITLEMENTS[planId].priority;
}

export function selectHighlightedMatches(
  matches: readonly MediaInsightRetrievalMatch[],
  options: SelectHighlightedMatchesOptions,
): MediaInsightRetrievalMatch[] {
  if (options.categories.size === 0) {
    return [];
  }

  const limits = options.limits ?? HIGHLIGHTED_PLAN_LIMITS;

  const eligible = matches
    .filter((match) => match.planId !== "community")
    .filter((match) => !options.citedBusinessIds.has(match.businessId))
    .filter((match) => options.categories.has(match.category))
    .filter(
      (match) =>
        options.eligibleBusinessIds === undefined ||
        options.eligibleBusinessIds.has(match.businessId),
    )
    .slice()
    .sort(
      (left, right) =>
        planPriority(right.planId) - planPriority(left.planId) ||
        right.score - left.score ||
        left.mediaId.localeCompare(right.mediaId),
    );

  const selected: MediaInsightRetrievalMatch[] = [];
  const seenBusinesses = new Set<string>();
  const counts = { commerce: 0, trades: 0 };

  for (const candidate of eligible) {
    if (seenBusinesses.has(candidate.businessId)) {
      continue;
    }

    const plan = candidate.planId === "commerce" ? "commerce" : "trades";

    if (counts[plan] >= limits[plan]) {
      continue;
    }

    seenBusinesses.add(candidate.businessId);
    counts[plan] += 1;
    selected.push(candidate);
  }

  return selected;
}
