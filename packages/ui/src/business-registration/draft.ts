import type { BusinessCategory, BusinessSubcategory } from "@aqui-suena/api/categories";
import {
  businessCategoryKind,
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import { createEmptyBusinessCatalog } from "@aqui-suena/api/client/business-catalog";
import {
  type BusinessBillingPeriod,
  DEFAULT_BUSINESS_BILLING_PERIOD,
} from "@aqui-suena/ui/business-registration/plan";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessDraftCatalog,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export type BusinessRegistrationDraft = {
  readonly classification: BusinessClassificationDraft;
  readonly details: BusinessDetailsDraft;
  readonly plan: BusinessPlanDraft;
  readonly flyer: BusinessFlyerDraft;
  readonly catalog: BusinessDraftCatalog;
};

export const EMPTY_BUSINESS_PLAN: BusinessPlanDraft = {
  planId: null,
  billingPeriod: DEFAULT_BUSINESS_BILLING_PERIOD,
};

export const EMPTY_BUSINESS_FLYER: BusinessFlyerDraft = {
  ownsMedia: false,
};

function normalizeClassification(input: {
  readonly category: unknown;
  readonly subcategory: unknown;
}): BusinessClassificationDraft {
  const category: BusinessCategory | null = isRegistrationBusinessCategory(input.category)
    ? input.category
    : null;

  let subcategory: BusinessSubcategory | null = null;

  if (
    (category === "trades" || category === "professional") &&
    isRegistrationBusinessSubcategory(input.subcategory) &&
    isSubcategoryOf(category, input.subcategory)
  ) {
    subcategory = input.subcategory;
  }

  return { category, subcategory, categoryOther: null, subcategoryOther: null };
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
      offersEmergency24h: false,
      offers24hService: false,
    },
    plan: EMPTY_BUSINESS_PLAN,
    flyer: EMPTY_BUSINESS_FLYER,
    catalog: createEmptyBusinessCatalog(),
  };
}

function detailsForCategory(
  details: BusinessDetailsDraft,
  category: BusinessCategory | null,
): BusinessDetailsDraft {
  const kind = businessCategoryKind(category);

  return {
    ...details,
    offersEmergency24h: kind === "services" && details.offersEmergency24h,
    offers24hService: kind === "commerce" && details.offers24hService,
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

  const classification = normalizeClassification(mergeDefined(base, patch));

  return {
    ...draft,
    classification,
    details: detailsForCategory(draft.details, classification.category),
  };
}

export function updateBusinessDetails(
  draft: BusinessRegistrationDraft,
  patch: Partial<BusinessDetailsDraft>,
): BusinessRegistrationDraft {
  return {
    ...draft,
    details: detailsForCategory(mergeDefined(draft.details, patch), draft.classification.category),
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

export function updateBusinessFlyer(
  draft: BusinessRegistrationDraft,
  patch: Partial<BusinessFlyerDraft>,
): BusinessRegistrationDraft {
  return {
    ...draft,
    flyer: mergeDefined(draft.flyer, patch),
  };
}

export function updateBusinessCatalog(
  draft: BusinessRegistrationDraft,
  patch: Partial<BusinessDraftCatalog>,
): BusinessRegistrationDraft {
  return {
    ...draft,
    catalog: mergeDefined(draft.catalog, patch),
  };
}
