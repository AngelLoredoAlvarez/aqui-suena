import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { MediaInsightKind } from "@aqui-suena/api/domain/support/media/media-insight";

export type MediaInsightCandidateFilter = {
  readonly businessId?: string;
  readonly kind?: MediaInsightKind;
  readonly category?: BusinessCategory;
};

export type MediaInsightCandidate = {
  readonly mediaId: string;
  readonly businessId: string;
  readonly accountId: string;
  readonly kind: MediaInsightKind;
  readonly category: BusinessCategory;
  readonly planId: PlanId;
  readonly document: string;
  readonly ocrText: string | null;
  readonly caption: string | null;
  readonly embedding: readonly number[];
};

export type MediaInsightCandidateQuery = MediaInsightCandidateFilter & {
  readonly limit: number;
};

export type MediaInsightCandidateIdsQuery = MediaInsightCandidateFilter & {
  readonly mediaIds: readonly string[];
};

export interface MediaInsightCandidates {
  list(query: MediaInsightCandidateQuery): Promise<MediaInsightCandidate[]>;
  listByMediaIds(query: MediaInsightCandidateIdsQuery): Promise<MediaInsightCandidate[]>;
}
