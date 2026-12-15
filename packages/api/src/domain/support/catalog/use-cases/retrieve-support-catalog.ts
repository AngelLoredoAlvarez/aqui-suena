import { tokenizeForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import type {
  SupportCatalogCandidate,
  SupportCatalogCandidateQuery,
  SupportCatalogCandidates,
  SupportCatalogRetrievalMatch,
  SupportCatalogRetrievalQuery,
  SupportCatalogRetriever,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import {
  SUPPORT_CATALOG_KEYWORD_WEIGHT,
  SUPPORT_CATALOG_MAX_QUERY_TERMS,
  SUPPORT_CATALOG_RETRIEVAL_CANDIDATE_CAP,
  SUPPORT_CATALOG_RETRIEVAL_MIN_SCORE,
  SUPPORT_CATALOG_RETRIEVAL_TOP_K,
  SUPPORT_CATALOG_SEMANTIC_WEIGHT,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { cosineSimilarity } from "@aqui-suena/api/domain/support/media/cosine-similarity";
import type { MediaEmbeddingModel } from "@aqui-suena/api/domain/support/media/media-embedding";

export type RetrieveSupportCatalogOptions = {
  readonly candidates: SupportCatalogCandidates;
  readonly embedding: Pick<MediaEmbeddingModel, "embedQuery" | "model">;
  readonly topK?: number;
  readonly candidateCap?: number;
  readonly minScore?: number;
  readonly onError?: (message: string, error: unknown) => void;
};

function searchTerms(text: string): string[] {
  return [...new Set(tokenizeForMatch(text))].slice(0, SUPPORT_CATALOG_MAX_QUERY_TERMS);
}

export class RetrieveSupportCatalog implements SupportCatalogRetriever {
  private readonly topK: number;
  private readonly candidateCap: number;
  private readonly minScore: number;

  constructor(private readonly options: RetrieveSupportCatalogOptions) {
    this.topK = options.topK ?? SUPPORT_CATALOG_RETRIEVAL_TOP_K;
    this.candidateCap = options.candidateCap ?? SUPPORT_CATALOG_RETRIEVAL_CANDIDATE_CAP;
    this.minScore = options.minScore ?? SUPPORT_CATALOG_RETRIEVAL_MIN_SCORE;
  }

  async retrieve(query: SupportCatalogRetrievalQuery): Promise<SupportCatalogRetrievalMatch[]> {
    const terms = searchTerms(query.text);

    if (terms.length === 0) {
      return [];
    }

    const candidateQuery: SupportCatalogCandidateQuery = {
      limit: this.candidateCap,
      embeddingModel: this.options.embedding.model,
      ...(query.kind === undefined ? {} : { kind: query.kind }),
    };

    const [candidates, queryEmbedding] = await Promise.all([
      this.loadCandidates(candidateQuery),
      this.queryEmbedding(query.text),
    ]);

    return candidates
      .map((candidate) => this.toMatch(candidate, terms, queryEmbedding))
      .filter((match) => match.score >= this.minScore)
      .sort((left, right) => {
        if (left.score !== right.score) {
          return right.score - left.score;
        }

        const byKind = left.kind.localeCompare(right.kind);

        return byKind !== 0 ? byKind : left.targetId.localeCompare(right.targetId);
      })
      .slice(0, this.topK);
  }

  private async loadCandidates(
    query: SupportCatalogCandidateQuery,
  ): Promise<SupportCatalogCandidate[]> {
    try {
      return await this.options.candidates.list(query);
    } catch (error) {
      this.report("support-catalog-retrieval: candidate read failed", error);

      return [];
    }
  }

  private async queryEmbedding(text: string): Promise<number[] | null> {
    try {
      return await this.options.embedding.embedQuery(text);
    } catch (error) {
      this.report("support-catalog-retrieval: query embedding failed", error);

      return null;
    }
  }

  private toMatch(
    candidate: SupportCatalogCandidate,
    terms: readonly string[],
    queryEmbedding: readonly number[] | null,
  ): SupportCatalogRetrievalMatch {
    const semantic =
      queryEmbedding === null
        ? 0
        : Math.max(0, cosineSimilarity(queryEmbedding, candidate.embedding));

    const score =
      SUPPORT_CATALOG_SEMANTIC_WEIGHT * semantic +
      SUPPORT_CATALOG_KEYWORD_WEIGHT * this.keywordCoverage(candidate, terms);

    return {
      kind: candidate.kind,
      targetId: candidate.targetId,
      businessId: candidate.businessId,
      score,
    };
  }

  private keywordCoverage(candidate: SupportCatalogCandidate, terms: readonly string[]): number {
    const words = new Set(tokenizeForMatch(candidate.document));
    const matched = terms.reduce((count, term) => count + (words.has(term) ? 1 : 0), 0);

    return matched / terms.length;
  }

  private report(message: string, error: unknown): void {
    if (this.options.onError !== undefined) {
      this.options.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
