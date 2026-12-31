import type { BusinessCategory } from "@aqui-suena/api/domain/directory/contracts/categories";
import { ENTITLEMENTS, type PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import * as v from "valibot";

export const BUSINESS_PRODUCT_CONDITIONS = ["new", "used", "rebuilt"] as const;
export const BUSINESS_PRODUCT_ALLERGENS = [
  "gluten",
  "egg",
  "dairy",
  "tree-nuts",
  "soy",
  "shellfish",
] as const;
export const BUSINESS_SERVICE_MODALITIES = ["in-person", "online", "home"] as const;

export type BusinessProductCondition = (typeof BUSINESS_PRODUCT_CONDITIONS)[number];
export type BusinessProductAllergen = (typeof BUSINESS_PRODUCT_ALLERGENS)[number];
export type BusinessServiceModality = (typeof BUSINESS_SERVICE_MODALITIES)[number];

export const businessProductConditionSchema = v.picklist(BUSINESS_PRODUCT_CONDITIONS);
export const businessProductAllergenSchema = v.picklist(BUSINESS_PRODUCT_ALLERGENS);
export const businessServiceModalitySchema = v.picklist(BUSINESS_SERVICE_MODALITIES);

const requiredText = (maxLength: number) =>
  v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(maxLength));
const optionalText = (maxLength: number) => v.pipe(v.string(), v.trim(), v.maxLength(maxLength));

function uniqueIds<T extends { readonly id: string }>(items: T[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

function serviceWorkLinksWithinLimit(
  entries: {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly serviceId: string | null;
  }[],
): boolean {
  const limit = ENTITLEMENTS.trades.workEntriesPerService;
  const counts = new Map<string, number>();

  for (const entry of entries) {
    const serviceId = entry.serviceId ?? null;

    if (serviceId === null) {
      continue;
    }

    const next = (counts.get(serviceId) ?? 0) + 1;

    if (next > limit) {
      return false;
    }

    counts.set(serviceId, next);
  }

  return true;
}

const priceCentsSchema = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(999_999_999));

export const businessProductSchema = v.object({
  id: requiredText(100),
  name: requiredText(120),
  priceCents: priceCentsSchema,
  description: optionalText(300),
  ingredients: v.pipe(v.array(requiredText(60)), v.maxLength(50)),
  allergens: v.pipe(
    v.array(businessProductAllergenSchema),
    v.maxLength(BUSINESS_PRODUCT_ALLERGENS.length),
  ),
  partCode: optionalText(60),
  brand: optionalText(80),
  condition: v.nullable(businessProductConditionSchema),
  warranty: optionalText(80),
  compatibility: v.pipe(v.array(requiredText(80)), v.maxLength(30)),
  ownsMedia: v.boolean(),
});

export const businessDraftServiceSchema = v.object({
  id: requiredText(100),
  name: requiredText(120),
  description: optionalText(300),
  modality: v.nullable(businessServiceModalitySchema),
  priceCents: v.optional(v.nullable(priceCentsSchema), null),
});

export const businessDraftWorkEntrySchema = v.object({
  id: requiredText(100),
  title: requiredText(120),
  description: requiredText(200),
  serviceId: v.optional(v.nullable(requiredText(100)), null),
});

export const businessDraftWorkPhotosSchema = v.object({
  ownsMedia: v.boolean(),
});

export const businessDraftCatalogSchema = v.object({
  products: v.pipe(
    v.array(businessProductSchema),
    v.maxLength(ENTITLEMENTS.commerce.products),
    v.check(uniqueIds, "product ids must be unique"),
  ),
  services: v.pipe(
    v.array(businessDraftServiceSchema),
    v.maxLength(ENTITLEMENTS.trades.services),
    v.check(uniqueIds, "service ids must be unique"),
  ),
  workEntries: v.pipe(
    v.array(businessDraftWorkEntrySchema),
    v.maxLength(ENTITLEMENTS.trades.workEntries),
    v.check(uniqueIds, "work entry ids must be unique"),
    v.check(
      serviceWorkLinksWithinLimit,
      `work entries may link at most ${ENTITLEMENTS.trades.workEntriesPerService} per service`,
    ),
  ),
  workPhotos: businessDraftWorkPhotosSchema,
});

export type BusinessDraftProduct = v.InferOutput<typeof businessProductSchema>;
export type BusinessDraftService = v.InferOutput<typeof businessDraftServiceSchema>;
export type BusinessDraftWorkEntry = v.InferOutput<typeof businessDraftWorkEntrySchema>;
export type BusinessDraftWorkPhotos = v.InferOutput<typeof businessDraftWorkPhotosSchema>;
export type BusinessDraftCatalog = v.InferOutput<typeof businessDraftCatalogSchema>;

export function createEmptyBusinessCatalog(): BusinessDraftCatalog {
  return {
    products: [],
    services: [],
    workEntries: [],
    workPhotos: { ownsMedia: false },
  };
}

export const EMPTY_BUSINESS_DRAFT_CATALOG: BusinessDraftCatalog = createEmptyBusinessCatalog();

export type BusinessCatalogKind = "products" | "services" | "professional-services";

export function businessCatalogKind(input: {
  readonly category: BusinessCategory | null;
  readonly planId: PlanId | null;
}): BusinessCatalogKind | null {
  if (input.planId === "commerce") {
    return "products";
  }

  if (input.planId === "trades") {
    return input.category === "professional" ? "professional-services" : "services";
  }

  return null;
}
