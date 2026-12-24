import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { SupportDirectoryClassification } from "@aqui-suena/api/domain/support/answer/support-directory-classification";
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
  readonly requestedDay?: number;
  readonly listing?: boolean;
  readonly delivery?: boolean;
  readonly location?: string;
  readonly locationLabel?: string;
  readonly classification?: SupportDirectoryClassification;
  readonly afterMinute?: number;
  readonly productFilterMiss?: boolean;
};

export type SupportBusinessProduct = {
  readonly productId: string;
  readonly name: string;
  readonly description: string | null;
  readonly price: number;
};

export type SupportBusinessService = {
  readonly serviceId: string;
  readonly name: string;
  readonly description: string | null;
  readonly basePrice: number | null;
};

export type SupportBusinessProfileEntry = {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: BusinessCategory;
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly hours: readonly Hour[];
  readonly currentLocalTime: string | null;
  readonly timezone: string;
  readonly openNow: boolean | null;
  readonly closesAt: string | null;
  readonly products: readonly SupportBusinessProduct[];
  readonly productTotal: number;
  readonly services: readonly SupportBusinessService[];
  readonly serviceTotal: number;
};

export type SupportBusinessProfileEvidence = {
  readonly entries: readonly SupportBusinessProfileEntry[];
};

export type SupportProductMatchEntry = {
  readonly businessId: string;
  readonly businessName: string;
  readonly businessCategory: BusinessCategory;
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly planId?: PlanId;
  readonly products: readonly SupportBusinessProduct[];
  readonly totalProducts: number;
};

export type SupportProductMatchEvidence = {
  readonly entries: readonly SupportProductMatchEntry[];
  readonly totalBusinesses: number;
};

export type SupportEvidencePack = {
  readonly entries: readonly SupportEvidenceEntry[];
  readonly directory?: SupportDirectoryEvidence;
  readonly businessProfiles?: SupportBusinessProfileEvidence;
  readonly productMatches?: SupportProductMatchEvidence;
};
