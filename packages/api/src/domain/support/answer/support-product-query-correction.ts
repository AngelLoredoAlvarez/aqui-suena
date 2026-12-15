import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import {
  correctTermWithVocabulary,
  type SupportVocabulary,
} from "@aqui-suena/api/domain/support/answer/support-typo-tolerance";

export function productQueryTerms(query: ProductQuery): readonly string[] {
  const terms = new Set<string>(query.terms);

  for (const segment of query.segments ?? []) {
    for (const term of segment.terms) {
      terms.add(term);
    }
  }

  return [...terms];
}

export function mapProductQueryTerms(
  query: ProductQuery,
  mapTerm: (term: string) => string,
): ProductQuery {
  const mapTerms = (terms: readonly string[]): string[] => {
    const mappedTerms: string[] = [];

    for (const term of terms) {
      const mapped = mapTerm(term);

      if (!mappedTerms.includes(mapped)) {
        mappedTerms.push(mapped);
      }
    }

    return mappedTerms;
  };

  const terms = mapTerms(query.terms);
  const segments = query.segments?.map((segment) => ({
    ...segment,
    terms: mapTerms(segment.terms),
  }));

  return {
    ...query,
    terms,
    ...(segments === undefined ? {} : { segments }),
  };
}

export function correctProductQuery(
  query: ProductQuery,
  vocabulary: SupportVocabulary,
): ProductQuery {
  if (vocabulary.terms.size === 0) {
    return query;
  }

  const corrections = new Map<string, string>();

  for (const term of productQueryTerms(query)) {
    corrections.set(term, correctTermWithVocabulary(term, vocabulary) ?? term);
  }

  return mapProductQueryTerms(query, (term) => corrections.get(term) ?? term);
}
