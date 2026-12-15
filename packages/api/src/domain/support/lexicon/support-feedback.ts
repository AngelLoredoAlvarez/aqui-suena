import {
  foldForMatch,
  normalizeSupportText,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";
import type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
import {
  isKnownVocabularyTerm,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export type SupportFeedbackPolicy = {
  readonly feedbackRetentionSeconds: number;
  readonly learnedVariantRetentionSeconds: number;
  readonly minFrequency: number;
  readonly minConfidence: number;
  readonly maxPairsPerTurn: number;
  readonly maxVariantLength: number;
  readonly maxAggregateCandidates: number;
  readonly maxLearnedVariants: number;
};

export const DEFAULT_SUPPORT_FEEDBACK_POLICY: SupportFeedbackPolicy = {
  feedbackRetentionSeconds: 24 * 60 * 60,
  learnedVariantRetentionSeconds: 30 * 24 * 60 * 60,
  minFrequency: 3,
  minConfidence: 0.6,
  maxPairsPerTurn: 8,
  maxVariantLength: 40,
  maxAggregateCandidates: 500,
  maxLearnedVariants: 500,
};

export type SupportFeedbackKind = "unresolved" | "accepted_correction";

export type SupportFeedbackPair = {
  readonly variant: string;
  readonly canonical: string;
};

export type SupportFeedbackObservation = {
  readonly pairs: readonly SupportFeedbackPair[];
  readonly offers: readonly (SupportFeedbackPair & { readonly query: string })[];
};

export type SupportFeedbackEvent = SupportFeedbackPair & {
  readonly id: string;
  readonly kind: SupportFeedbackKind;
  readonly createdAt: Date;
  readonly expiresAt: Date;
};

export type SupportSuggestionOffer = SupportFeedbackPair & {
  readonly id: string;
  readonly conversationId: string;
  readonly query: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
};

export type SupportFeedbackAggregate = SupportFeedbackPair & {
  readonly unresolvedCount: number;
  readonly acceptedCount: number;
};

export type SupportLearnedVariant = SupportFeedbackPair & {
  readonly frequency: number;
  readonly acceptedCount: number;
  readonly confidence: number;
  readonly updatedAt: Date;
  readonly expiresAt: Date;
};

export type SupportFeedbackPurgeCounts = {
  readonly events: number;
  readonly offers: number;
  readonly variants: number;
};

export interface SupportLearnedVariantSource {
  loadLearnedVariants(input: {
    readonly now: Date;
    readonly limit: number;
  }): Promise<readonly SupportLearnedVariant[]>;
}

export interface SupportFeedbackRepository extends SupportLearnedVariantSource {
  recordEvents(events: readonly SupportFeedbackEvent[]): Promise<void>;
  replacePendingOffers(input: {
    readonly conversationId: string;
    readonly offers: readonly SupportSuggestionOffer[];
  }): Promise<void>;
  takePendingOffers(input: {
    readonly conversationId: string;
    readonly now: Date;
  }): Promise<readonly SupportSuggestionOffer[]>;
  listAggregates(input: {
    readonly now: Date;
    readonly limit: number;
  }): Promise<readonly SupportFeedbackAggregate[]>;
  upsertLearnedVariants(input: {
    readonly now: Date;
    readonly entries: readonly SupportLearnedVariant[];
    readonly limit: number;
  }): Promise<void>;
  deleteExpired(now: Date): Promise<SupportFeedbackPurgeCounts>;
}

const IGNORED_FEEDBACK_TERMS = new Set([
  ...SUPPORT_LANGUAGE_RESOURCES.es.stopwords,
  ...SUPPORT_LANGUAGE_RESOURCES.en.stopwords,
  ...SUPPORT_LANGUAGE_RESOURCES.es.listingAndDateTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.en.listingAndDateTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.es.genericProductTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.en.genericProductTerms,
]);

function allowedPair(
  variantValue: string,
  canonicalValue: string,
  vocabulary: SupportVocabulary,
  policy: SupportFeedbackPolicy,
): SupportFeedbackPair | null {
  const variant = foldForMatch(variantValue);
  const canonical = foldForMatch(canonicalValue);

  if (
    variant.length < 2 ||
    canonical.length < 2 ||
    variant.length > policy.maxVariantLength ||
    canonical.length > policy.maxVariantLength ||
    variant === canonical ||
    !/^[a-z0-9]+$/u.test(variant) ||
    !/^[a-z0-9]+$/u.test(canonical) ||
    IGNORED_FEEDBACK_TERMS.has(variant) ||
    IGNORED_FEEDBACK_TERMS.has(canonical) ||
    !vocabulary.terms.has(canonical) ||
    isKnownVocabularyTerm(variant, vocabulary)
  ) {
    return null;
  }

  return { variant, canonical };
}

function tokensOf(value: string): string[] {
  const normalized = normalizeSupportText(value);

  return normalized.length === 0 ? [] : normalized.split(" ").filter((token) => token.length > 0);
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}

export function deriveSupportFeedbackObservations(input: {
  readonly message: string;
  readonly suggestions: readonly SupportSuggestion[];
  readonly vocabulary: SupportVocabulary;
  readonly policy?: Partial<SupportFeedbackPolicy>;
}): SupportFeedbackObservation {
  const policy = { ...DEFAULT_SUPPORT_FEEDBACK_POLICY, ...input.policy };
  const sourceTokens = tokensOf(input.message);

  if (sourceTokens.length === 0) {
    return { pairs: [], offers: [] };
  }

  const pairs: SupportFeedbackPair[] = [];
  const offers: SupportFeedbackObservation["offers"][number][] = [];
  const seenPairs = new Set<string>();
  const seenOffers = new Set<string>();

  const addPair = (pair: SupportFeedbackPair | null): void => {
    if (pair === null || pairs.length >= policy.maxPairsPerTurn) {
      return;
    }

    const key = `${pair.variant}\0${pair.canonical}`;

    if (seenPairs.has(key)) {
      return;
    }

    seenPairs.add(key);
    pairs.push(pair);
  };

  for (const suggestion of input.suggestions) {
    if (pairs.length >= policy.maxPairsPerTurn) {
      break;
    }

    const query = tokensOf(suggestion.query).join(" ");
    const targetTokens = query.length === 0 ? [] : query.split(" ");

    if (targetTokens.length === 0) {
      continue;
    }

    const suggestionPairs: SupportFeedbackPair[] = [];

    if (sourceTokens.length === targetTokens.length) {
      for (let index = 0; index < sourceTokens.length; index += 1) {
        const source = sourceTokens[index];
        const target = targetTokens[index];

        if (source === undefined || target === undefined || source === target) {
          continue;
        }

        const pair = allowedPair(source, target, input.vocabulary, policy);

        if (pair !== null) {
          suggestionPairs.push(pair);
        }
      }
    } else if (targetTokens.length === 1) {
      const target = targetTokens[0];

      if (target !== undefined) {
        const candidates = [
          ...new Set(
            sourceTokens.filter(
              (token) =>
                token !== target &&
                !IGNORED_FEEDBACK_TERMS.has(token) &&
                !isKnownVocabularyTerm(token, input.vocabulary),
            ),
          ),
        ];

        if (candidates.length === 1 && candidates[0] !== undefined) {
          const pair = allowedPair(candidates[0], target, input.vocabulary, policy);

          if (pair !== null) {
            suggestionPairs.push(pair);
          }
        }
      }
    }

    for (const pair of suggestionPairs) {
      addPair(pair);

      if (offers.length >= policy.maxPairsPerTurn) {
        continue;
      }

      const offerKey = `${pair.variant}\0${pair.canonical}\0${query}`;

      if (seenOffers.has(offerKey)) {
        continue;
      }

      seenOffers.add(offerKey);
      offers.push({ ...pair, query });
    }
  }

  return { pairs, offers };
}

export function selectLearnedVariants(input: {
  readonly aggregates: readonly SupportFeedbackAggregate[];
  readonly vocabulary: SupportVocabulary;
  readonly policy: SupportFeedbackPolicy;
}): Omit<SupportLearnedVariant, "updatedAt" | "expiresAt">[] {
  const byVariant = new Map<
    string,
    (Omit<SupportLearnedVariant, "updatedAt" | "expiresAt"> & { unambiguous: boolean })[]
  >();

  for (const aggregate of input.aggregates) {
    if (aggregate.unresolvedCount < input.policy.minFrequency) {
      continue;
    }

    const pair = allowedPair(
      aggregate.variant,
      aggregate.canonical,
      input.vocabulary,
      input.policy,
    );

    if (pair === null) {
      continue;
    }

    const confidence = Math.min(
      1,
      Math.max(0, aggregate.acceptedCount / Math.max(1, aggregate.unresolvedCount)),
    );

    if (confidence < input.policy.minConfidence) {
      continue;
    }

    const entry = {
      variant: pair.variant,
      canonical: pair.canonical,
      frequency: aggregate.unresolvedCount,
      acceptedCount: aggregate.acceptedCount,
      confidence,
      unambiguous: true,
    };
    const existing = byVariant.get(pair.variant);

    if (existing === undefined) {
      byVariant.set(pair.variant, [entry]);
    } else {
      existing.push(entry);
    }
  }

  const selected: Omit<SupportLearnedVariant, "updatedAt" | "expiresAt">[] = [];

  for (const entries of byVariant.values()) {
    const ranked = [...entries].sort(
      (left, right) =>
        right.acceptedCount - left.acceptedCount ||
        right.confidence - left.confidence ||
        right.frequency - left.frequency ||
        compareText(left.canonical, right.canonical),
    );
    const top = ranked[0];
    const next = ranked[1];

    if (top === undefined) {
      continue;
    }

    const ambiguous =
      next !== undefined &&
      next.acceptedCount === top.acceptedCount &&
      next.confidence === top.confidence &&
      next.frequency === top.frequency;

    if (ambiguous) {
      continue;
    }

    selected.push({
      variant: top.variant,
      canonical: top.canonical,
      frequency: top.frequency,
      acceptedCount: top.acceptedCount,
      confidence: top.confidence,
    });
  }

  return selected
    .sort(
      (left, right) =>
        right.confidence - left.confidence || left.variant.localeCompare(right.variant),
    )
    .slice(0, input.policy.maxLearnedVariants);
}
