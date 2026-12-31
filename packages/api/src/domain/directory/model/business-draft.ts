import type {
  BusinessDraftCatalog,
  BusinessDraftProduct,
  BusinessDraftService,
  BusinessDraftWorkEntry,
} from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import {
  businessCatalogKind,
  createEmptyBusinessCatalog,
} from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import type {
  BusinessCategory,
  BusinessProductTemplate,
  BusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  businessCategoryKind,
  businessProductTemplate,
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import { getEntitlements, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";

export type {
  BusinessDraftCatalog,
  BusinessDraftProduct,
  BusinessDraftService,
  BusinessDraftWorkEntry,
  BusinessDraftWorkPhotos,
  BusinessProductAllergen,
  BusinessProductCondition,
  BusinessServiceModality,
} from "@aqui-suena/api/domain/directory/contracts/business-catalog";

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
  readonly catalog: BusinessDraftCatalog;
  readonly updatedAt: Date;
};

export type SaveBusinessDraftInput = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly plan: BusinessDraftPlan;
  readonly flyer: BusinessDraftFlyer;
  readonly catalog: BusinessDraftCatalog;
};

export interface BusinessDraftRepository {
  getByAccount(accountId: string): Promise<BusinessDraft | null>;
  save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft>;
  deleteByAccount(accountId: string): Promise<void>;
}

function uniqueValues<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

function normalizeProduct(
  product: BusinessDraftProduct,
  template: BusinessProductTemplate,
): BusinessDraftProduct {
  const isFood = template === "food";
  const isAutoParts = template === "auto-parts";

  return {
    id: product.id.trim(),
    name: product.name.trim(),
    priceCents: product.priceCents,
    description: product.description.trim(),
    ingredients: isFood ? uniqueValues(product.ingredients.map((value) => value.trim())) : [],
    allergens: isFood ? uniqueValues(product.allergens) : [],
    partCode: isAutoParts ? product.partCode.trim() : "",
    brand: isAutoParts ? product.brand.trim() : "",
    condition: isAutoParts ? (product.condition ?? "new") : null,
    warranty: isAutoParts ? product.warranty.trim() : "",
    compatibility: isAutoParts
      ? uniqueValues(product.compatibility.map((value) => value.trim()))
      : [],
    ownsMedia: product.ownsMedia,
  };
}

function normalizeService(
  service: BusinessDraftService,
  professional: boolean,
): BusinessDraftService {
  if (!professional) {
    return {
      id: service.id.trim(),
      name: service.name.trim(),
      description: service.description.trim(),
      modality: null,
      priceCents: service.priceCents ?? null,
    };
  }

  return {
    id: service.id.trim(),
    name: service.name.trim(),
    description: service.description.trim(),
    modality: service.modality ?? "in-person",
    priceCents: null,
  };
}

function normalizeWorkEntry(entry: BusinessDraftWorkEntry): BusinessDraftWorkEntry {
  const serviceId = entry.serviceId?.trim() ?? "";

  return {
    id: entry.id.trim(),
    title: entry.title.trim(),
    description: entry.description.trim(),
    serviceId: serviceId.length > 0 ? serviceId : null,
  };
}

function normalizeCatalog(
  catalog: BusinessDraftCatalog,
  category: BusinessCategory | null,
  planId: PlanId | null,
): BusinessDraftCatalog {
  const kind = businessCatalogKind({ category, planId });

  if (kind === null || planId === null) {
    return createEmptyBusinessCatalog();
  }

  const entitlements = getEntitlements(planId);

  if (kind === "products") {
    const template = businessProductTemplate(category);

    return {
      products: catalog.products
        .slice(0, entitlements.products)
        .map((product) => normalizeProduct(product, template)),
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    };
  }

  const professional = kind === "professional-services";

  const services = catalog.services
    .slice(0, entitlements.services)
    .map((service) => normalizeService(service, professional));

  const serviceIds = new Set(services.map((service) => service.id));
  const linkCounts = new Map<string, number>();

  return {
    products: [],
    services,
    workEntries: professional
      ? []
      : catalog.workEntries
          .slice(0, entitlements.workEntries)
          .map(normalizeWorkEntry)
          .map((entry) => {
            if (entry.serviceId === null || !serviceIds.has(entry.serviceId)) {
              return { ...entry, serviceId: null };
            }

            const used = linkCounts.get(entry.serviceId) ?? 0;

            if (used >= entitlements.workEntriesPerService) {
              return { ...entry, serviceId: null };
            }

            linkCounts.set(entry.serviceId, used + 1);

            return entry;
          }),
    workPhotos: professional ? { ownsMedia: false } : { ownsMedia: catalog.workPhotos.ownsMedia },
  };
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
    catalog: normalizeCatalog(input.catalog, category, input.plan.planId),
  };
}
