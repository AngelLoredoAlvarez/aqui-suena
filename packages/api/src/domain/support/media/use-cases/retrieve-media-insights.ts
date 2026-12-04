import { cosineSimilarity } from "@aqui-suena/api/domain/support/media/cosine-similarity";
import type { MediaEmbeddingModel } from "@aqui-suena/api/domain/support/media/media-embedding";
import type {
  MediaInsightCandidate,
  MediaInsightCandidateFilter,
  MediaInsightCandidates,
} from "@aqui-suena/api/domain/support/media/media-insight-candidates";
import type { MediaInsightKeywordIndex } from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import {
  MAX_MEDIA_INSIGHT_KEYWORD_TERMS,
  mediaInsightSearchTerms,
} from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import type {
  MediaInsightRetrievalMatch,
  MediaInsightRetrievalQuery,
  MediaInsightRetriever,
} from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import {
  MEDIA_INSIGHT_KEYWORD_WEIGHT,
  MEDIA_INSIGHT_RETRIEVAL_CANDIDATE_CAP,
  MEDIA_INSIGHT_RETRIEVAL_KEYWORD_LIMIT,
  MEDIA_INSIGHT_RETRIEVAL_MIN_SCORE,
  MEDIA_INSIGHT_RETRIEVAL_TOP_K,
  MEDIA_INSIGHT_SEMANTIC_WEIGHT,
} from "@aqui-suena/api/domain/support/media/media-insight-retriever";

export type RetrieveMediaInsightsOptions = {
  readonly candidates: MediaInsightCandidates;
  readonly keywordIndex: Pick<MediaInsightKeywordIndex, "search">;
  readonly embedding: Pick<MediaEmbeddingModel, "embedQuery">;
  readonly topK?: number;
  readonly candidateCap?: number;
  readonly keywordLimit?: number;
  readonly minScore?: number;
  readonly onError?: (message: string, error: unknown) => void;
};

export class RetrieveMediaInsights implements MediaInsightRetriever {
  private readonly topK: number;
  private readonly candidateCap: number;
  private readonly keywordLimit: number;
  private readonly minScore: number;

  constructor(private readonly options: RetrieveMediaInsightsOptions) {
    this.topK = options.topK ?? MEDIA_INSIGHT_RETRIEVAL_TOP_K;
    this.candidateCap = options.candidateCap ?? MEDIA_INSIGHT_RETRIEVAL_CANDIDATE_CAP;
    this.keywordLimit = options.keywordLimit ?? MEDIA_INSIGHT_RETRIEVAL_KEYWORD_LIMIT;
    this.minScore = options.minScore ?? MEDIA_INSIGHT_RETRIEVAL_MIN_SCORE;
  }

  async retrieve(query: MediaInsightRetrievalQuery): Promise<MediaInsightRetrievalMatch[]> {
    const terms = mediaInsightSearchTerms(query.text).slice(0, MAX_MEDIA_INSIGHT_KEYWORD_TERMS);

    if (terms.length === 0) {
      return [];
    }

    const filters = this.filters(query);

    const [candidates, queryEmbedding] = await Promise.all([
      this.loadCandidates(filters, query.text),
      this.queryEmbedding(query.text),
    ]);

    return [...candidates.values()]
      .map((candidate) => this.toMatch(candidate, terms, queryEmbedding))
      .filter((match) => match.score >= this.minScore)
      .sort((left, right) =>
        left.score === right.score
          ? left.mediaId.localeCompare(right.mediaId)
          : right.score - left.score,
      )
      .slice(0, this.topK);
  }

  private async loadCandidates(
    filters: MediaInsightCandidateFilter,
    text: string,
  ): Promise<Map<string, MediaInsightCandidate>> {
    const [pool, keywordIds] = await Promise.all([
      this.options.candidates.list({ ...filters, limit: this.candidateCap }),
      this.keywordIds(text),
    ]);

    const byId = new Map(pool.map((candidate) => [candidate.mediaId, candidate] as const));

    const missing = keywordIds.filter((mediaId) => !byId.has(mediaId));

    if (missing.length === 0) {
      return byId;
    }

    try {
      const extra = await this.options.candidates.listByMediaIds({
        ...filters,
        mediaIds: missing,
      });

      for (const candidate of extra) {
        byId.set(candidate.mediaId, candidate);
      }
    } catch (error) {
      this.report("media-insight-retrieval: keyword candidates failed", error);
    }

    return byId;
  }

  private async keywordIds(text: string): Promise<string[]> {
    try {
      const matches = await this.options.keywordIndex.search({
        text,
        limit: this.keywordLimit,
      });

      return matches.map((match) => match.mediaId);
    } catch (error) {
      this.report("media-insight-retrieval: keyword search failed", error);

      return [];
    }
  }

  private async queryEmbedding(text: string): Promise<number[] | null> {
    try {
      return await this.options.embedding.embedQuery(text);
    } catch (error) {
      this.report("media-insight-retrieval: query embedding failed", error);

      return null;
    }
  }

  private toMatch(
    candidate: MediaInsightCandidate,
    terms: readonly string[],
    queryEmbedding: readonly number[] | null,
  ): MediaInsightRetrievalMatch {
    const semantic =
      queryEmbedding === null
        ? 0
        : Math.max(0, cosineSimilarity(queryEmbedding, candidate.embedding));

    const score =
      MEDIA_INSIGHT_SEMANTIC_WEIGHT * semantic +
      MEDIA_INSIGHT_KEYWORD_WEIGHT * this.keywordCoverage(candidate, terms);

    return {
      mediaId: candidate.mediaId,
      businessId: candidate.businessId,
      accountId: candidate.accountId,
      kind: candidate.kind,
      category: candidate.category,
      planId: candidate.planId,
      document: candidate.document,
      ocrText: candidate.ocrText,
      caption: candidate.caption,
      score,
    };
  }

  private keywordCoverage(candidate: MediaInsightCandidate, terms: readonly string[]): number {
    const words = new Set(
      mediaInsightSearchTerms(
        [candidate.document, candidate.ocrText ?? "", candidate.caption ?? ""].join(" "),
      ),
    );

    const matched = terms.reduce((count, term) => count + (words.has(term) ? 1 : 0), 0);

    return matched / terms.length;
  }

  private filters(query: MediaInsightRetrievalQuery): MediaInsightCandidateFilter {
    return {
      ...(query.businessId === undefined ? {} : { businessId: query.businessId }),
      ...(query.kind === undefined ? {} : { kind: query.kind }),
      ...(query.category === undefined ? {} : { category: query.category }),
    };
  }

  private report(message: string, error: unknown): void {
    if (this.options.onError !== undefined) {
      this.options.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
