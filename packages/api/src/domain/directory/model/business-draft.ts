import type {
  BusinessCategory,
  BusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  businessCategoryKind,
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";

export type BusinessDraftClassification = {
  readonly category: BusinessCategory | null;
  readonly subcategory: BusinessSubcategory | null;
  readonly categoryOther: string | null;
  readonly subcategoryOther: string | null;
};

export const BUSINESS_DELIVERY_CONDITIONS = [
  "distance",
  "zone",
  "minimum-order",
  "schedule",
  "other",
] as const;

export type BusinessDeliveryCondition = (typeof BUSINESS_DELIVERY_CONDITIONS)[number];

export type BusinessDeliveryPricing = "free" | "paid";

export type BusinessTimeRange = {
  readonly open: string;
  readonly close: string;
};

export type BusinessWeeklyHour = BusinessTimeRange & {
  readonly day: number;
};

export type BusinessSpecialHour = {
  readonly date: string;
  readonly label: string;
  readonly closed: boolean;
  readonly ranges: readonly BusinessTimeRange[];
};

export type BusinessDraftDetails = {
  readonly name: string;
  readonly phone: string;
  readonly phoneCountry: string;
  readonly whatsapp: string;
  readonly whatsappCountry: string;
  readonly address: string;
  readonly weeklyHours: readonly BusinessWeeklyHour[];
  readonly specialHours: readonly BusinessSpecialHour[];
  readonly delivery: boolean;
  readonly deliveryPricing: BusinessDeliveryPricing;
  readonly deliveryConditions: readonly BusinessDeliveryCondition[];
  readonly deliveryConditionOther: string;
  readonly ownsMedia: boolean;
  readonly offersEmergency24h: boolean;
  readonly offers24hService: boolean;
};

export const BUSINESS_BILLING_PERIODS = ["monthly", "annual"] as const;

export type BusinessBillingPeriod = (typeof BUSINESS_BILLING_PERIODS)[number];

export type BusinessDraftPlan = {
  readonly planId: PlanId | null;
  readonly billingPeriod: BusinessBillingPeriod;
};

export type BusinessDraftFlyer = {
  readonly ownsMedia: boolean;
};

export type BusinessDraft = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly plan: BusinessDraftPlan;
  readonly flyer: BusinessDraftFlyer;
  readonly updatedAt: Date;
};

export type SaveBusinessDraftInput = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly plan: BusinessDraftPlan;
  readonly flyer: BusinessDraftFlyer;
};

export interface BusinessDraftRepository {
  getByAccount(accountId: string): Promise<BusinessDraft | null>;
  save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft>;
  deleteByAccount(accountId: string): Promise<void>;
}

/** Drops classification values that do not belong together before persisting. */
export function normalizeBusinessDraft(input: SaveBusinessDraftInput): SaveBusinessDraftInput {
  const rawCategory = input.classification.category;
  const category = isRegistrationBusinessCategory(rawCategory) ? rawCategory : null;
  let subcategory: BusinessSubcategory | null = null;

  if (
    (category === "trades" || category === "professional") &&
    input.classification.subcategory !== null &&
    isRegistrationBusinessSubcategory(input.classification.subcategory) &&
    isSubcategoryOf(category, input.classification.subcategory)
  ) {
    subcategory = input.classification.subcategory;
  }

  const kind = businessCategoryKind(category);

  return {
    classification: {
      category,
      subcategory,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: {
      ...input.details,
      offersEmergency24h: kind === "services" && input.details.offersEmergency24h,
      offers24hService: kind === "commerce" && input.details.offers24hService,
    },
    plan: { ...input.plan },
    flyer: { ...input.flyer },
  };
}
