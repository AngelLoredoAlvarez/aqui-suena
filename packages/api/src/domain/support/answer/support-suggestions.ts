import { productQueryDisplayLabel } from "@aqui-suena/api/domain/support/answer/support-business-format";
import {
  editDistance,
  foldForMatch,
  normalizeSupportText,
  phoneticToken,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  findSupportDirectoryClassification,
  resolveSupportDirectoryClassification,
  supportDirectoryClassificationLabel,
} from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  type SupportProductCategoryGroup,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { productQuerySegments } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import {
  correctTermWithVocabulary,
  fuzzyTokenMatch,
  isKnownVocabularyTerm,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export const SUPPORT_SUGGESTION_KINDS = ["corrected_query", "product", "category"] as const;

export type SupportSuggestionKind = (typeof SUPPORT_SUGGESTION_KINDS)[number];

export const MAX_SUPPORT_SUGGESTIONS = 4;
export const MAX_SUPPORT_SUGGESTION_LABEL_LENGTH = 80;
export const MAX_SUPPORT_SUGGESTION_QUERY_LENGTH = 120;
const MAX_NEIGHBOR_SUGGESTIONS_PER_TERM = 2;
const MAX_NEIGHBOR_TERM_LENGTH = 40;
const NEIGHBOR_EDIT_DISTANCE_LIMIT = 3;

export type SupportSuggestion = {
  readonly kind: SupportSuggestionKind;
  readonly label: string;
  readonly query: string;
};

export type SupportSuggestionCandidate = {
  readonly kind: "product" | "category";
  readonly label: string;
  readonly query?: string;
};

export type SupportSuggestionInput = {
  readonly message: string;
  readonly locale: SupportLocale;
  readonly vocabulary: SupportVocabulary;
  readonly groups?: readonly SupportProductCategoryGroup[];
  readonly candidates?: readonly SupportSuggestionCandidate[];
};

export const SUPPORT_SUGGESTION_STRINGS = {
  es: {
    correctedQuery: (label: string) => `¿Quisiste decir "${label}"?`,
    search: (label: string) => `Buscar ${label}`,
  },
  en: {
    correctedQuery: (label: string) => `Did you mean "${label}"?`,
    search: (label: string) => `Search ${label}`,
  },
} as const satisfies Record<
  SupportLocale,
  {
    readonly correctedQuery: (label: string) => string;
    readonly search: (label: string) => string;
  }
>;

const IGNORED_CANDIDATE_TERMS = new Set([
  ...SUPPORT_LANGUAGE_RESOURCES.es.stopwords,
  ...SUPPORT_LANGUAGE_RESOURCES.en.stopwords,
  ...SUPPORT_LANGUAGE_RESOURCES.es.listingAndDateTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.en.listingAndDateTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.es.genericProductTerms,
  ...SUPPORT_LANGUAGE_RESOURCES.en.genericProductTerms,
]);

type RankedTerm = {
  readonly term: string;
  readonly distance: number;
};

function boundText(value: string, maxLength: number): string {
  const normalized = value.replace(/\s+/gu, " ").trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return normalized.slice(0, maxLength).trimEnd();
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}

function nearestVocabularyTerms(
  term: string,
  vocabulary: SupportVocabulary,
  limit: number,
): string[] {
  const normalized = foldForMatch(term);

  if (normalized.length < 4 || limit <= 0) {
    return [];
  }

  const normalizedPhonetic = phoneticToken(normalized);
  const ranked: RankedTerm[] = [];

  for (const candidate of vocabulary.terms) {
    if (
      candidate.length < 2 ||
      candidate.length > MAX_NEIGHBOR_TERM_LENGTH ||
      candidate === normalized ||
      IGNORED_CANDIDATE_TERMS.has(candidate) ||
      !fuzzyTokenMatch(normalized, candidate)
    ) {
      continue;
    }

    if (termVariants(candidate).some((variant) => termVariants(normalized).includes(variant))) {
      continue;
    }

    ranked.push({
      term: candidate,
      distance: editDistance(
        normalizedPhonetic,
        phoneticToken(candidate),
        NEIGHBOR_EDIT_DISTANCE_LIMIT,
      ),
    });
  }

  return ranked
    .sort((left, right) => left.distance - right.distance || compareText(left.term, right.term))
    .slice(0, limit)
    .map((entry) => entry.term);
}

export function buildSupportSuggestions(input: SupportSuggestionInput): SupportSuggestion[] {
  const locale = input.locale;
  const strings = SUPPORT_SUGGESTION_STRINGS[locale];
  const groups = input.groups ?? DEFAULT_PRODUCT_CATEGORY_GROUPS;
  const normalizedMessage = normalizeSupportText(input.message);
  const tokens = normalizedMessage.length === 0 ? [] : normalizedMessage.split(" ");
  const vocabulary = input.vocabulary;

  if (tokens.length === 0) {
    return [];
  }

  const query = productQuery(normalizedMessage, groups);
  const displayLabel = productQueryDisplayLabel(query, locale);
  const currentMessageKey = foldForMatch(normalizedMessage);
  const currentProductKey = displayLabel === null ? null : foldForMatch(displayLabel);

  const suggestions: SupportSuggestion[] = [];
  const seenQueries = new Set<string>();

  const addSuggestion = (
    kind: SupportSuggestionKind,
    labelBase: string,
    queryValue: string,
    options: { readonly skipCurrentProduct: boolean; readonly skipCurrentMessage: boolean },
  ): void => {
    if (suggestions.length >= MAX_SUPPORT_SUGGESTIONS) {
      return;
    }

    const query = foldForMatch(queryValue);

    if (
      query.length === 0 ||
      query.length > MAX_SUPPORT_SUGGESTION_QUERY_LENGTH ||
      seenQueries.has(query) ||
      (options.skipCurrentMessage && query === currentMessageKey) ||
      (options.skipCurrentProduct && query === currentProductKey)
    ) {
      return;
    }

    const labelBaseClean = boundText(labelBase, MAX_SUPPORT_SUGGESTION_LABEL_LENGTH);

    const renderedLabel =
      kind === "corrected_query"
        ? strings.correctedQuery(labelBaseClean)
        : strings.search(labelBaseClean);
    const label = boundText(renderedLabel, MAX_SUPPORT_SUGGESTION_LABEL_LENGTH);

    if (label.length === 0) {
      return;
    }

    seenQueries.add(query);
    suggestions.push({ kind, label, query });
  };

  const correctedTokens: string[] = [];
  const correctedSourceTokens = new Set<string>();
  let changed = false;

  for (const token of tokens) {
    const corrected = correctTermWithVocabulary(token, vocabulary);

    if (corrected !== null && corrected !== token) {
      correctedTokens.push(corrected);
      correctedSourceTokens.add(token);
      changed = true;
    } else {
      correctedTokens.push(token);
    }
  }

  if (changed) {
    const correctedMessage = correctedTokens.join(" ");

    const correctedQuery = productQuery(correctedMessage, groups);

    const normalizedMessageKey = foldForMatch(normalizedMessage);

    const originalResolution = resolveSupportDirectoryClassification(normalizedMessage);

    const originalHadExactClassification =
      originalResolution.classification !== null &&
      originalResolution.correctedText === normalizedMessageKey;

    const classification =
      !originalHadExactClassification && correctedSourceTokens.size === 1
        ? findSupportDirectoryClassification(correctedMessage)
        : null;

    const correctedDisplay =
      productQueryDisplayLabel(correctedQuery, locale) ??
      (classification === null
        ? null
        : supportDirectoryClassificationLabel(classification, locale)) ??
      correctedMessage;

    const boundedDisplay = boundText(correctedDisplay, MAX_SUPPORT_SUGGESTION_QUERY_LENGTH);

    const correctedQueryText =
      correctedMessage.length <= MAX_SUPPORT_SUGGESTION_QUERY_LENGTH
        ? correctedMessage
        : boundedDisplay;

    if (correctedQueryText.length > 0) {
      addSuggestion("corrected_query", correctedDisplay, correctedQueryText, {
        skipCurrentMessage: true,
        skipCurrentProduct: false,
      });
    }
  }

  for (const candidate of input.candidates ?? []) {
    addSuggestion(candidate.kind, candidate.label, candidate.query ?? candidate.label, {
      skipCurrentMessage: true,
      skipCurrentProduct: true,
    });
  }

  for (const category of query.categories) {
    const label = category.labels?.[locale] ?? category.name;

    addSuggestion("category", label, label, {
      skipCurrentMessage: true,
      skipCurrentProduct: true,
    });
  }

  for (const segment of productQuerySegments(query)) {
    const entries = segment.terms.map((term, index) => ({
      term,
      display: segment.displayTerms?.[index] ?? term,
    }));

    const segmentHasUnknownTerm = entries.some(
      ({ term, display }) =>
        !isKnownVocabularyTerm(term, vocabulary) && !isKnownVocabularyTerm(display, vocabulary),
    );

    for (const { term, display } of entries) {
      if (correctedSourceTokens.has(display) || correctedSourceTokens.has(term)) {
        continue;
      }

      if (isKnownVocabularyTerm(term, vocabulary) || isKnownVocabularyTerm(display, vocabulary)) {
        if (segmentHasUnknownTerm) {
          addSuggestion("product", display, display, {
            skipCurrentMessage: true,
            skipCurrentProduct: true,
          });
        }

        continue;
      }

      for (const neighbor of nearestVocabularyTerms(
        term,
        vocabulary,
        MAX_NEIGHBOR_SUGGESTIONS_PER_TERM,
      )) {
        addSuggestion("product", neighbor, neighbor, {
          skipCurrentMessage: true,
          skipCurrentProduct: true,
        });
      }
    }
  }

  return suggestions;
}
