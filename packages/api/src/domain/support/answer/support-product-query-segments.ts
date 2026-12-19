import {
  foldForTokenization,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";
import type { SupportProductCategoryGroup } from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  MAX_PRODUCT_QUERY_TERMS,
  type ProductQuery,
  type ProductQueryCategory,
  type ProductQuerySegment,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  fuzzyTokenMatch,
  isLeadingLetterVariant,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

const LANGUAGE_RESOURCES = SUPPORT_LANGUAGE_RESOURCES;

const STOPWORDS = new Set([...LANGUAGE_RESOURCES.es.stopwords, ...LANGUAGE_RESOURCES.en.stopwords]);

const LISTING_AND_DATE_TERMS = new Set([
  ...LANGUAGE_RESOURCES.es.listingAndDateTerms,
  ...LANGUAGE_RESOURCES.en.listingAndDateTerms,
]);

const GENERIC_PRODUCT_TERMS = new Set([
  ...LANGUAGE_RESOURCES.es.genericProductTerms,
  ...LANGUAGE_RESOURCES.en.genericProductTerms,
]);

const SEGMENT_CONNECTORS = new Set(["con", "y", "e", "and", "with"]);

const DISPLAY_CONNECTORS = new Set([
  "a",
  "al",
  "an",
  "and",
  "de",
  "del",
  "el",
  "en",
  "for",
  "from",
  "in",
  "la",
  "las",
  "los",
  "of",
  "or",
  "para",
  "por",
  "sin",
  "the",
  "to",
  "un",
  "una",
  "unas",
  "unos",
  "with",
  "without",
]);

type IndexedToken = {
  readonly token: string;
  readonly index: number;
};

type PendingTerm = {
  readonly token: string;
  readonly term: string;
  readonly generic: boolean;
  readonly position: number;
};

type ParseProductQueryOptions = {
  readonly allowedTokenIndexes?: ReadonlySet<number>;
};

function categoryFromGroup(group: SupportProductCategoryGroup): ProductQueryCategory {
  return {
    name: group.name,
    alternatives: group.alternatives,
    labels: { es: group.labelEs, en: group.labelEn },
  };
}

function categoryForToken(
  token: string,
  groups: readonly SupportProductCategoryGroup[],
): ProductQueryCategory | null {
  const variants = termVariants(token);

  for (const group of groups) {
    if (
      group.keywords.some(
        (keyword) => variants.includes(keyword) || fuzzyTokenMatch(token, keyword),
      )
    ) {
      return categoryFromGroup(group);
    }
  }

  return null;
}

function canonicalTerm(term: string): string {
  return termVariants(term).reduce((shortest, variant) =>
    variant.length < shortest.length ? variant : shortest,
  );
}

function addCategory(categories: ProductQueryCategory[], category: ProductQueryCategory): void {
  if (!categories.some((existing) => existing.name === category.name)) {
    categories.push(category);
  }
}

function appendTerm(terms: string[], displayTerms: string[], term: string, display: string): void {
  if (terms.includes(term)) {
    return;
  }

  const equivalentIndex = terms.findIndex((existing) => isLeadingLetterVariant(existing, term));

  if (equivalentIndex !== -1) {
    const existing = terms[equivalentIndex];

    if (existing !== undefined && term.length > existing.length) {
      terms[equivalentIndex] = term;
      displayTerms[equivalentIndex] = display;
    }

    return;
  }

  terms.push(term);
  displayTerms.push(display);
}

// Token indexes stay aligned with tokenizeForMatch(message) so allowed-token filters can apply.
function indexedSegments(message: string): IndexedToken[][] {
  const segments: IndexedToken[][] = [];
  let current: IndexedToken[] = [];
  let index = 0;

  for (const chunk of foldForTokenization(message).split(/[,+&/]/u)) {
    if (current.length > 0) {
      segments.push(current);
      current = [];
    }

    for (const token of chunk.match(/[a-z0-9]+/gu) ?? []) {
      if (SEGMENT_CONNECTORS.has(token)) {
        if (current.length > 0) {
          segments.push(current);
          current = [];
        }

        index += 1;
        continue;
      }

      current.push({ token, index });
      index += 1;
    }
  }

  if (current.length > 0) {
    segments.push(current);
  }

  return segments;
}

function buildDisplayPhrase(
  tokens: readonly string[],
  keptEntries: readonly PendingTerm[],
): string | undefined {
  const first = keptEntries[0];
  const last = keptEntries[keptEntries.length - 1];

  if (first === undefined || last === undefined) {
    return undefined;
  }

  const keptByPosition = new Map(
    keptEntries.map((entry) => [entry.position, entry.token] as const),
  );
  const parts: string[] = [];

  for (let position = first.position; position <= last.position; position += 1) {
    const kept = keptByPosition.get(position);

    if (kept !== undefined) {
      parts.push(kept);
      continue;
    }

    const token = tokens[position] ?? "";

    if (DISPLAY_CONNECTORS.has(token)) {
      parts.push(token);
    }
  }

  return parts.length > 0 ? parts.join(" ") : undefined;
}

function buildSegmentQuery(
  segmentTokens: readonly IndexedToken[],
  allowed: ReadonlySet<number> | null,
  groups: readonly SupportProductCategoryGroup[],
  maxTerms: number,
): ProductQuerySegment | null {
  const categories: ProductQueryCategory[] = [];
  const pending: PendingTerm[] = [];
  const tokens = segmentTokens.map((entry) => entry.token);

  for (const [position, indexed] of segmentTokens.entries()) {
    if (allowed !== null && !allowed.has(indexed.index)) continue;

    const token = indexed.token;

    if (/^\d+$/u.test(token)) continue;

    const category = categoryForToken(token, groups);

    if (category !== null) {
      addCategory(categories, category);
      continue;
    }

    const variants = termVariants(token);

    if (variants.some((variant) => STOPWORDS.has(variant))) continue;

    if (variants.some((variant) => LISTING_AND_DATE_TERMS.has(variant))) continue;

    const term = canonicalTerm(token);

    if (term.length < 2) continue;

    pending.push({
      token,
      term,
      generic: variants.some((variant) => GENERIC_PRODUCT_TERMS.has(variant)),
      position,
    });
  }

  if (pending.length === 0 && categories.length === 0) {
    return null;
  }

  const isAdjacentToSpecific = (entry: PendingTerm): boolean =>
    pending.some((other) => !other.generic && Math.abs(other.position - entry.position) === 1);

  const entries = pending.filter((entry) => !entry.generic || isAdjacentToSpecific(entry));

  const terms: string[] = [];

  const displayTerms: string[] = [];

  const keptEntries: PendingTerm[] = [];

  for (const entry of entries) {
    if (terms.length >= maxTerms) break;

    const before = terms.length;

    appendTerm(terms, displayTerms, entry.term, entry.token);

    if (terms.length > before) {
      keptEntries.push(entry);
    }
  }

  if (terms.length === 0 && categories.length === 0) {
    return null;
  }

  const displayPhrase = buildDisplayPhrase(tokens, keptEntries);

  return {
    terms,
    categories,
    displayTerms,
    ...(displayPhrase === undefined ? {} : { displayPhrase }),
  };
}

export function parseProductQuery(
  message: string,
  groups: readonly SupportProductCategoryGroup[],
  options: ParseProductQueryOptions = {},
): ProductQuery {
  const allowed = options.allowedTokenIndexes ?? null;
  const parsedSegments: ProductQuerySegment[] = [];
  let remaining = MAX_PRODUCT_QUERY_TERMS;

  for (const segmentTokens of indexedSegments(message)) {
    if (remaining <= 0) break;

    if (segmentTokens.length === 0) continue;

    const segment = buildSegmentQuery(segmentTokens, allowed, groups, remaining);

    if (segment === null) continue;

    parsedSegments.push(segment);
    remaining -= segment.terms.length;
  }

  const terms: string[] = [];
  const displayTerms: string[] = [];
  const categories: ProductQueryCategory[] = [];
  const singleSegment = parsedSegments.length === 1 ? parsedSegments[0] : undefined;

  for (const segment of parsedSegments) {
    for (const category of segment.categories) {
      addCategory(categories, category);
    }

    segment.terms.forEach((term, index) => {
      appendTerm(terms, displayTerms, term, segment.displayTerms?.[index] ?? term);
    });
  }

  return {
    terms,
    categories,
    displayTerms,
    ...(singleSegment?.displayPhrase === undefined
      ? {}
      : { displayPhrase: singleSegment.displayPhrase }),
    ...(parsedSegments.length > 1 ? { segments: parsedSegments } : {}),
  };
}
