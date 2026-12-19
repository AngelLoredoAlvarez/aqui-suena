import {
  foldForTokenization,
  termVariants,
  tokenizeForMatch,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import {
  MAX_JOINED_TOKEN_WINDOW,
  type ProductQuery,
  type ProductQuerySegment,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { fuzzyTokenMatch } from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export type ProductMatchCandidate<T> = {
  readonly businessId: string;
  readonly text: string;
  readonly value: T;
};

type BusinessCandidate<T> = {
  readonly matchedSegments: Set<number>;
  readonly values: T[];
};

const COMPLEMENT_MARKERS = new Set([
  "a",
  "al",
  "con",
  "de",
  "del",
  "en",
  "for",
  "from",
  "in",
  "of",
  "para",
  "por",
  "sin",
  "to",
  "with",
  "without",
]);

const PHRASE_SEPARATOR = /\n|[·|;]/u;

function tokenMatches(term: string, tokens: ReadonlySet<string>): boolean {
  if (tokens.has(term)) {
    return true;
  }

  for (const token of tokens) {
    if (fuzzyTokenMatch(term, token)) {
      return true;
    }
  }

  return false;
}

function matchesSegment(tokens: ReadonlySet<string>, segment: ProductQuerySegment): boolean {
  if (segment.terms.length === 0 && segment.categories.length === 0) {
    return false;
  }

  const termsMatch = segment.terms.every((term) => tokenMatches(term, tokens));

  const joinedMatch =
    segment.terms.length > 1 &&
    termVariants(segment.terms.join("")).some((variant) => tokenMatches(variant, tokens));

  if (!termsMatch && !joinedMatch) {
    return false;
  }

  return segment.categories.every((category) =>
    category.alternatives.some((alternative) => tokenMatches(alternative, tokens)),
  );
}

function tokensFromWords(words: readonly string[]): ReadonlySet<string> {
  const tokens = new Set(words.flatMap(termVariants));

  for (let size = 2; size <= MAX_JOINED_TOKEN_WINDOW; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      for (const variant of termVariants(words.slice(index, index + size).join(""))) {
        tokens.add(variant);
      }
    }
  }

  return tokens;
}

function productTextTokens(text: string): ReadonlySet<string> {
  return tokensFromWords(tokenizeForMatch(text));
}

function primaryTextTokens(text: string): ReadonlySet<string> {
  const tokens = new Set<string>();

  for (const phrase of foldForTokenization(text).split(PHRASE_SEPARATOR)) {
    const words = phrase.match(/[a-z0-9]+/gu) ?? [];
    const markerIndex = words.findIndex((word) => COMPLEMENT_MARKERS.has(word));
    const headWords = markerIndex === -1 ? words : words.slice(0, markerIndex);

    for (const token of tokensFromWords(headWords)) {
      tokens.add(token);
    }
  }

  return tokens;
}

function matchesPrimaryTopic(
  primaryTokens: ReadonlySet<string>,
  segments: readonly ProductQuerySegment[],
): boolean {
  return segments.some(
    (segment) =>
      segment.categories.some((category) =>
        category.alternatives.some((alternative) => tokenMatches(alternative, primaryTokens)),
      ) ||
      segment.terms.some((term) => tokenMatches(term, primaryTokens)) ||
      (segment.terms.length > 1 &&
        termVariants(segment.terms.join("")).some((variant) =>
          tokenMatches(variant, primaryTokens),
        )),
  );
}

export function productQuerySegments(query: ProductQuery): readonly ProductQuerySegment[] {
  return query.segments !== undefined && query.segments.length > 0 ? query.segments : [query];
}

export function matchesProductQuery(text: string, query: ProductQuery): boolean {
  const tokens = productTextTokens(text);
  const primaryTokens = primaryTextTokens(text);
  const segments = productQuerySegments(query);

  return (
    matchesPrimaryTopic(primaryTokens, segments) &&
    segments.every((segment) => matchesSegment(tokens, segment))
  );
}

export function selectProductsByBusinessQuery<T>(
  candidates: readonly ProductMatchCandidate<T>[],
  query: ProductQuery,
  limit: number,
): T[] {
  if (limit <= 0) {
    return [];
  }

  const segments = productQuerySegments(query);
  const businesses = new Map<string, BusinessCandidate<T>>();
  const businessOrder: string[] = [];

  for (const candidate of candidates) {
    const tokens = productTextTokens(candidate.text);
    const primaryTokens = primaryTextTokens(candidate.text);

    if (!matchesPrimaryTopic(primaryTokens, segments)) {
      continue;
    }

    const matched = segments.flatMap((segment, index) =>
      matchesSegment(tokens, segment) ? [index] : [],
    );

    if (matched.length === 0) {
      continue;
    }

    let business = businesses.get(candidate.businessId);

    if (business === undefined) {
      business = { matchedSegments: new Set<number>(), values: [] };
      businesses.set(candidate.businessId, business);
      businessOrder.push(candidate.businessId);
    }

    for (const index of matched) {
      business.matchedSegments.add(index);
    }

    business.values.push(candidate.value);
  }

  const results: T[] = [];

  for (const businessId of businessOrder) {
    const business = businesses.get(businessId);

    if (business === undefined || business.matchedSegments.size < segments.length) {
      continue;
    }

    for (const value of business.values) {
      results.push(value);

      if (results.length >= limit) {
        return results;
      }
    }
  }

  return results;
}
