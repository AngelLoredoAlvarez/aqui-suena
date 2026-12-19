export const MAX_PRODUCT_QUERY_TERMS = 8;
export const MAX_JOINED_TOKEN_WINDOW = 3;

export type ProductQueryCategory = {
  readonly name: string;
  readonly alternatives: readonly string[];
  readonly labels?: { readonly es: string; readonly en: string };
};

export type ProductQuerySegment = {
  readonly terms: readonly string[];
  readonly categories: readonly ProductQueryCategory[];
  readonly displayTerms?: readonly string[];
  readonly displayPhrase?: string;
};

export type ProductQuery = ProductQuerySegment & {
  readonly segments?: readonly ProductQuerySegment[];
};

export type ProductQueryOptions = {
  readonly allowedTerms?: readonly string[];
};
