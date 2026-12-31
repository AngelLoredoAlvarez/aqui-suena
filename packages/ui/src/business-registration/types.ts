import type { BusinessCategory, BusinessSubcategory } from "@aqui-suena/api/categories";
import type { PlanId } from "@aqui-suena/api/client/plans";
import type { BusinessBillingPeriod } from "@aqui-suena/ui/business-registration/plan";

export type {
  BusinessCatalogKind,
  BusinessDraftCatalog,
  BusinessDraftProduct,
  BusinessDraftService,
  BusinessDraftWorkEntry,
  BusinessDraftWorkPhotos,
  BusinessProductAllergen,
  BusinessProductCondition,
  BusinessProductTemplate,
  BusinessServiceModality,
} from "@aqui-suena/api/client/business-catalog";

export type BusinessClassificationDraft = {
  readonly category: BusinessCategory | null;
  readonly subcategory: BusinessSubcategory | null;
  readonly categoryOther: string | null;
  readonly subcategoryOther: string | null;
};

export type BusinessCategorySelection = BusinessClassificationDraft;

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

export type BusinessDetailsDraft = {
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

export type BusinessPlanDraft = {
  readonly planId: PlanId | null;
  readonly billingPeriod: BusinessBillingPeriod;
};

export type BusinessFlyerDraft = {
  readonly ownsMedia: boolean;
};

export type BusinessFlyerFieldErrors = {
  flyer?: "required";
  ownsMedia?: "required";
};

export type BusinessCategoryStepErrors = {
  category?: "required";
  subcategory?: "required";
};

export type BusinessDetailsFieldErrors = {
  name?: "required" | "invalid";
  phone?: "required" | "invalid";
  whatsapp?: "invalid";
  address?: "required";
  weeklyHours?: "invalid";
  specialHours?: "invalid";
  deliveryConditions?: "required" | "invalid";
  ownsMedia?: "required";
};
