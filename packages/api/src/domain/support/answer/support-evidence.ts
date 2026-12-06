import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { MediaInsightKind } from "@aqui-suena/api/domain/support/media/media-insight";

export type SupportEvidenceEntry = {
  readonly mediaId: string;
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: BusinessCategory;
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly planId: PlanId;
  readonly kind: MediaInsightKind;
  readonly document: string;
  readonly ocrText: string | null;
  readonly caption: string | null;
  readonly productId: string | null;
  readonly flyerId: string | null;
  readonly photoId: string | null;
  readonly productName: string | null;
  readonly productPrice: number | null;
  readonly workTitle: string | null;
  readonly hours: readonly Hour[];
  readonly imageUrl: string | null;
  readonly score: number;
};

export type SupportDirectoryEntry = {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: BusinessCategory;
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly hours: readonly Hour[];
  readonly currentLocalTime: string | null;
  readonly timezone: string;
  readonly openNow: boolean;
  readonly closesAt: string | null;
};

export type SupportDirectoryEvidence = {
  readonly entries: readonly SupportDirectoryEntry[];
  readonly totalOpen: number;
};

export type SupportEvidencePack = {
  readonly entries: readonly SupportEvidenceEntry[];
  readonly directory?: SupportDirectoryEvidence;
};
