import {
  foldForMatch,
  termVariants,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  productCategoryGroupKeywords,
  type SupportProductCategoryGroup,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import {
  correctTermWithVocabulary,
  fuzzyTokenMatch,
  isLeadingLetterVariant,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export const MAX_PRODUCT_QUERY_TERMS = 8;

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

const PRODUCT_INTENT_PATTERNS: readonly RegExp[] = [
  ...LANGUAGE_RESOURCES.es.intent.product,
  ...LANGUAGE_RESOURCES.en.intent.product,
];

export type ProductQueryCategory = {
  readonly name: string;
  readonly alternatives: readonly string[];
  readonly labels?: { readonly es: string; readonly en: string };
};

export type ProductQuery = {
  readonly terms: readonly string[];
  readonly categories: readonly ProductQueryCategory[];
  readonly displayTerms?: readonly string[];
};

export const PRODUCT_CATEGORY_KEYWORDS: readonly string[] = productCategoryGroupKeywords();

function categoryFromGroup(group: SupportProductCategoryGroup): ProductQueryCategory {
  return {
    name: group.name,
    alternatives: group.alternatives,
    labels: { es: group.labelEs, en: group.labelEn },
  };
}

function tokenize(text: string): string[] {
  return foldForMatch(text).match(/[a-z0-9]+/gu) ?? [];
}

function canonicalTerm(term: string): string {
  return termVariants(term).reduce((shortest, variant) =>
    variant.length < shortest.length ? variant : shortest,
  );
}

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

export function productQuery(
  message: string,
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
): ProductQuery {
  const terms: string[] = [];
  const categories: ProductQueryCategory[] = [];
  const displayTerms: string[] = [];

  for (const token of tokenize(message)) {
    if (/^\d+$/u.test(token)) continue;

    const category = categoryForToken(token, groups);

    if (category !== null) {
      if (!categories.some((existing) => existing.name === category.name)) {
        categories.push(category);
      }

      continue;
    }

    const variants = termVariants(token);

    if (variants.some((variant) => STOPWORDS.has(variant))) continue;

    if (variants.some((variant) => LISTING_AND_DATE_TERMS.has(variant))) continue;

    if (variants.some((variant) => GENERIC_PRODUCT_TERMS.has(variant))) continue;

    const term = canonicalTerm(token);

    if (term.length < 2) continue;

    if (terms.includes(term)) continue;

    const equivalentIndex = terms.findIndex((existing) => isLeadingLetterVariant(existing, term));

    if (equivalentIndex !== -1) {
      const existing = terms[equivalentIndex];

      if (existing !== undefined && term.length > existing.length) {
        terms[equivalentIndex] = term;
        displayTerms[equivalentIndex] = token;
      }

      continue;
    }

    terms.push(term);
    displayTerms.push(token);

    if (terms.length >= MAX_PRODUCT_QUERY_TERMS) break;
  }

  return { terms, categories, displayTerms };
}

const CHEAPEST_PATTERNS: readonly RegExp[] = [
  ...LANGUAGE_RESOURCES.es.intent.cheapest,
  ...LANGUAGE_RESOURCES.en.intent.cheapest,
];

export function requestsCheapestProduct(message: string): boolean {
  const text = foldForMatch(message);

  return CHEAPEST_PATTERNS.some((pattern) => pattern.test(text));
}

export function isSpecificProductQuery(
  message: string,
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
): boolean {
  const query = productQuery(message, groups);

  if (query.terms.length === 0 && query.categories.length === 0) {
    return false;
  }

  if (requestsCheapestProduct(message)) {
    return true;
  }

  const text = foldForMatch(message);

  const words = tokenize(message);
  const itemCount = query.terms.length + query.categories.length;

  if (words.length <= 2 && itemCount <= 2) {
    return true;
  }

  return PRODUCT_INTENT_PATTERNS.some((pattern) => pattern.test(text));
}

export function matchesProductQuery(text: string, query: ProductQuery): boolean {
  if (query.terms.length === 0 && query.categories.length === 0) {
    return false;
  }

  const words = tokenize(text);
  const tokens = new Set(words.flatMap(termVariants));

  for (let size = 2; size <= 3; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      for (const variant of termVariants(words.slice(index, index + size).join(""))) {
        tokens.add(variant);
      }
    }
  }

  const termsMatch = query.terms.every((term) => tokenMatches(term, tokens));

  const joinedMatch =
    query.terms.length > 1 &&
    termVariants(query.terms.join("")).some((variant) => tokenMatches(variant, tokens));

  if (!termsMatch && !joinedMatch) {
    return false;
  }

  return query.categories.every((category) =>
    category.alternatives.some((alternative) => tokenMatches(alternative, tokens)),
  );
}

export function correctProductQuery(
  query: ProductQuery,
  vocabulary: SupportVocabulary,
): ProductQuery {
  if (vocabulary.terms.size === 0) {
    return query;
  }

  const terms: string[] = [];

  for (const term of query.terms) {
    const corrected = correctTermWithVocabulary(term, vocabulary) ?? term;

    if (!terms.includes(corrected)) {
      terms.push(corrected);
    }
  }

  return { ...query, terms };
}
