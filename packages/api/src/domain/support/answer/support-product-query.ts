import {
  foldForMatch,
  tokenizeForMatch,
} from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";
import {
  DEFAULT_PRODUCT_CATEGORY_GROUPS,
  productCategoryGroupKeywords,
  type SupportProductCategoryGroup,
} from "@aqui-suena/api/domain/support/answer/support-product-category-groups";
import type {
  ProductQuery,
  ProductQueryOptions,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { parseProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-segments";
import { allowedTokenIndexes } from "@aqui-suena/api/domain/support/answer/support-term-grounding";

export {
  correctProductQuery,
  mapProductQueryTerms,
  productQueryTerms,
} from "@aqui-suena/api/domain/support/answer/support-product-query-correction";
export {
  matchesProductQuery,
  type ProductMatchCandidate,
  productQuerySegments,
  selectProductsByBusinessQuery,
} from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
export {
  MAX_PRODUCT_QUERY_TERMS,
  type ProductQuery,
  type ProductQueryCategory,
  type ProductQueryOptions,
  type ProductQuerySegment,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";

export const PRODUCT_CATEGORY_KEYWORDS: readonly string[] = productCategoryGroupKeywords();

const LANGUAGE_RESOURCES = SUPPORT_LANGUAGE_RESOURCES;

const PRODUCT_INTENT_PATTERNS: readonly RegExp[] = [
  ...LANGUAGE_RESOURCES.es.intent.product,
  ...LANGUAGE_RESOURCES.en.intent.product,
];

const CHEAPEST_PATTERNS: readonly RegExp[] = [
  ...LANGUAGE_RESOURCES.es.intent.cheapest,
  ...LANGUAGE_RESOURCES.en.intent.cheapest,
];

export function productQuery(
  message: string,
  groups: readonly SupportProductCategoryGroup[] = DEFAULT_PRODUCT_CATEGORY_GROUPS,
  options: ProductQueryOptions = {},
): ProductQuery {
  const allowed =
    options.allowedTerms === undefined
      ? undefined
      : allowedTokenIndexes(tokenizeForMatch(message), options.allowedTerms);

  return parseProductQuery(
    message,
    groups,
    allowed === undefined ? {} : { allowedTokenIndexes: allowed },
  );
}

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
  const words = tokenizeForMatch(message);
  const itemCount = query.terms.length + query.categories.length;

  if (words.length <= 2 && itemCount <= 2) {
    return true;
  }

  return PRODUCT_INTENT_PATTERNS.some((pattern) => pattern.test(text));
}
