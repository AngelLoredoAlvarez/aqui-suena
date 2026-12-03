export const DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT = 20;
export const MAX_MEDIA_INSIGHT_KEYWORD_LIMIT = 100;
export const MAX_MEDIA_INSIGHT_KEYWORD_TERMS = 16;

export type MediaInsightKeywordQuery = {
  readonly text: string;
  readonly limit?: number;
};

export type MediaInsightKeywordMatch = {
  readonly mediaId: string;
};

export interface MediaInsightKeywordIndex {
  sync(mediaId: string): Promise<void>;
  remove(mediaId: string): Promise<void>;
  search(query: MediaInsightKeywordQuery): Promise<MediaInsightKeywordMatch[]>;
}

export function mediaInsightSearchTerms(text: string): string[] {
  const terms =
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];

  return [...new Set(terms)];
}

export function mediaInsightKeywordExpression(text: string): string | null {
  const terms = mediaInsightSearchTerms(text).slice(0, MAX_MEDIA_INSIGHT_KEYWORD_TERMS);

  if (terms.length === 0) {
    return null;
  }

  return terms.map((term) => `"${term}"`).join(" OR ");
}

export function mediaInsightKeywordLimit(limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit)) {
    return DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT;
  }

  const bounded = Math.trunc(limit);

  if (bounded < 1) {
    return DEFAULT_MEDIA_INSIGHT_KEYWORD_LIMIT;
  }

  return Math.min(bounded, MAX_MEDIA_INSIGHT_KEYWORD_LIMIT);
}
