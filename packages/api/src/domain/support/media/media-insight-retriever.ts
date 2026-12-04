import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { MediaInsightKind } from "@aqui-suena/api/domain/support/media/media-insight";

export const MEDIA_INSIGHT_RETRIEVAL_TOP_K = 5;
export const MEDIA_INSIGHT_RETRIEVAL_CANDIDATE_CAP = 200;
export const MEDIA_INSIGHT_RETRIEVAL_KEYWORD_LIMIT = 100;
export const MEDIA_INSIGHT_RETRIEVAL_MIN_SCORE = 0.3;
export const MEDIA_INSIGHT_SEMANTIC_WEIGHT = 0.6;
export const MEDIA_INSIGHT_KEYWORD_WEIGHT = 0.4;

export type MediaInsightRetrievalQuery = {
  readonly text: string;
  readonly businessId?: string;
  readonly kind?: MediaInsightKind;
  readonly category?: BusinessCategory;
};

export type MediaInsightRetrievalMatch = {
  readonly mediaId: string;
  readonly businessId: string;
  readonly accountId: string;
  readonly kind: MediaInsightKind;
  readonly category: BusinessCategory;
  readonly planId: PlanId;
  readonly document: string;
  readonly ocrText: string | null;
  readonly caption: string | null;
  readonly score: number;
};

export interface MediaInsightRetriever {
  retrieve(query: MediaInsightRetrievalQuery): Promise<MediaInsightRetrievalMatch[]>;
}
