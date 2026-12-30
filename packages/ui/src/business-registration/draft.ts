import type { BusinessCategory, BusinessSubcategory } from "@aqui-suena/api/categories";
import {
  isBusinessCategory,
  isBusinessSubcategory,
  isOtherSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import {
  type BusinessBillingPeriod,
  DEFAULT_BUSINESS_BILLING_PERIOD,
} from "@aqui-suena/ui/business-registration/plan";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export type BusinessRegistrationDraft = {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft;
  readonly plan: BusinessPlanDraft;
};

export const EMPTY_BUSINESS_PLAN: BusinessPlanDraft = {
  planId: null,
  billingPeriod: DEFAULT_BUSINESS_BILLING_PERIOD,
};

function textOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function normalizeClassification(input: {
  readonly category: unknown;
  readonly subcategory: unknown;
  readonly categoryOther: unknown;
  readonly subcategoryOther: unknown;
}): BusinessClassificationDraft {
  const category: BusinessCategory | null = isBusinessCategory(input.category)
    ? input.category
    : null;

  const categoryOther = category === "other" ? textOrNull(input.categoryOther) : null;

  let subcategory: BusinessSubcategory | null = null;

  if (
    (category === "trades" || category === "professional") &&
    isBusinessSubcategory(input.subcategory) &&
    isSubcategoryOf(category, input.subcategory)
  ) {
    subcategory = input.subcategory;
  }

  const subcategoryOther =
    subcategory !== null && isOtherSubcategory(subcategory)
      ? textOrNull(input.subcategoryOther)
      : null;

  return { category, subcategory, categoryOther, subcategoryOther };
}

function mergeDefined<T extends object>(base: T, patch: Partial<T>): T {
  const entries = Object.entries(patch).filter(([, value]) => value !== undefined);

  return { ...base, ...Object.fromEntries(entries) } as T;
}

export const EMPTY_BUSINESS_CLASSIFICATION: BusinessClassificationDraft = {
  category: null,
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
};

export function createEmptyBusinessDraft(): BusinessRegistrationDraft {
  return {
    classification: EMPTY_BUSINESS_CLASSIFICATION,
    details: {
      name: "",
      phone: "",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      ownsMedia: false,
    },
    plan: EMPTY_BUSINESS_PLAN,
  };
}

export function updateBusinessClassification(
  draft: BusinessRegistrationDraft,
  patch: Partial<BusinessClassificationDraft>,
): BusinessRegistrationDraft {
  const current = draft.classification;

  const categoryChanged = patch.category !== undefined && patch.category !== current.category;

  const base: BusinessClassificationDraft = categoryChanged
    ? {
        category: patch.category ?? null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }
    : current;

  return {
    ...draft,
    classification: normalizeClassification(mergeDefined(base, patch)),
  };
}

export function updateBusinessDetails(
  draft: BusinessRegistrationDraft,
  patch: Partial<BusinessDetailsDraft>,
): BusinessRegistrationDraft {
  return {
    ...draft,
    details: mergeDefined(draft.details, patch),
  };
}

export function updateBusinessPlan(
  draft: BusinessRegistrationDraft,
  patch: {
    readonly planId?: BusinessPlanDraft["planId"];
    readonly billingPeriod?: BusinessBillingPeriod;
  },
): BusinessRegistrationDraft {
  return {
    ...draft,
    plan: mergeDefined(draft.plan, patch),
  };
}
