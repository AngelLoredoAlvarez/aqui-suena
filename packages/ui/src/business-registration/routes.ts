import {
  type BusinessCategory,
  type BusinessSubcategory,
  businessCategoryKind,
  isRegistrationBusinessCategory,
  isRegistrationBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import type { BusinessCatalogKind } from "@aqui-suena/api/client/business-catalog";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";

export const businessRegistrationRoutes = {
  category: "/owner/register",
  subcategory: "/owner/register/subcategory",
  details: "/owner/register/details",
  plan: "/owner/register/plan",
  planCompare: "/owner/register/plan/compare",
  flyer: "/owner/register/flyer",
  products: "/owner/register/products",
  productForm: "/owner/register/products/form",
  services: "/owner/register/services",
  serviceWorks: "/owner/register/services/works",
  spot: "/owner/register/spot",
  publish: "/owner/register/publish",
  payment: "/owner/register/payment",
  published: "/owner/register/published",
} as const;

export function businessRegistrationCatalogRootPath(kind: BusinessCatalogKind): string {
  return kind === "products"
    ? businessRegistrationRoutes.products
    : businessRegistrationRoutes.services;
}

export function businessProductFormPath(productId?: string | null): string {
  if (productId === undefined || productId === null || productId.length === 0) {
    return businessRegistrationRoutes.productForm;
  }

  return `${businessRegistrationRoutes.productForm}?id=${encodeURIComponent(productId)}`;
}

function appendParam(params: URLSearchParams, key: string, value: string | null): void {
  const trimmed = value?.trim() ?? "";

  if (trimmed.length > 0) {
    params.set(key, trimmed);
  }
}

export function businessSubcategoryPath(category: "trades" | "professional"): string {
  return `${businessRegistrationRoutes.subcategory}?category=${encodeURIComponent(category)}`;
}

export function businessRegistrationBackPath({
  pathname,
  classification,
}: {
  pathname: string;
  classification?: Partial<BusinessClassificationDraft> | null;
}): string | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";

  if (normalized === businessRegistrationRoutes.category) {
    return "/owner";
  }

  if (normalized === businessRegistrationRoutes.subcategory) {
    return businessRegistrationRoutes.category;
  }

  if (normalized === businessRegistrationRoutes.details) {
    const category = classification?.category;

    return category === "trades" || category === "professional"
      ? businessSubcategoryPath(category)
      : businessRegistrationRoutes.category;
  }

  if (normalized === businessRegistrationRoutes.plan) {
    if (classification?.category != null) {
      return businessDetailsPath({
        category: classification.category,
        subcategory: classification.subcategory ?? null,
        categoryOther: null,
        subcategoryOther: null,
      });
    }

    return businessRegistrationRoutes.details;
  }

  if (normalized === businessRegistrationRoutes.planCompare) {
    return businessRegistrationRoutes.plan;
  }

  if (normalized === businessRegistrationRoutes.flyer) {
    return businessRegistrationRoutes.plan;
  }

  if (normalized === businessRegistrationRoutes.products) {
    return businessRegistrationRoutes.flyer;
  }

  if (normalized === businessRegistrationRoutes.productForm) {
    return businessRegistrationRoutes.products;
  }

  if (normalized === businessRegistrationRoutes.services) {
    return businessRegistrationRoutes.flyer;
  }

  if (normalized === businessRegistrationRoutes.serviceWorks) {
    return businessRegistrationRoutes.services;
  }

  if (
    normalized === businessRegistrationRoutes.spot ||
    normalized === businessRegistrationRoutes.publish
  ) {
    const kind = businessCategoryKind(classification?.category ?? null);

    if (kind === "commerce") {
      return businessRegistrationRoutes.products;
    }

    if (kind === "services") {
      return businessRegistrationRoutes.services;
    }

    return businessRegistrationRoutes.flyer;
  }

  if (normalized === businessRegistrationRoutes.payment) {
    return businessRegistrationRoutes.publish;
  }

  if (normalized === businessRegistrationRoutes.published) {
    return businessRegistrationRoutes.flyer;
  }

  return null;
}

export function businessRegistrationResumePath(
  classification: BusinessClassificationDraft,
  details?: BusinessDetailsDraft,
  plan?: BusinessPlanDraft,
): string {
  const { category } = classification;

  if (category === null || !isRegistrationBusinessCategory(category)) {
    return businessRegistrationRoutes.category;
  }

  if (category === "trades" || category === "professional") {
    const subcategory = classification.subcategory;

    const complete =
      subcategory !== null &&
      isRegistrationBusinessSubcategory(subcategory) &&
      isSubcategoryOf(category, subcategory);

    if (!complete) {
      return businessSubcategoryPath(category);
    }
  }

  if (details !== undefined && Object.keys(validateBusinessDetails(details)).length === 0) {
    if (plan !== undefined && plan.planId !== null) {
      return businessRegistrationRoutes.flyer;
    }

    return businessRegistrationRoutes.plan;
  }

  return businessDetailsPath(classification);
}

export function businessDetailsPath(selection: BusinessClassificationDraft): string {
  const params = new URLSearchParams();

  if (selection.category !== null && isRegistrationBusinessCategory(selection.category)) {
    appendParam(params, "category", selection.category);
  }

  if (selection.subcategory !== null && isRegistrationBusinessSubcategory(selection.subcategory)) {
    appendParam(params, "subcategory", selection.subcategory);
  }

  const query = params.toString();

  return query.length === 0
    ? businessRegistrationRoutes.details
    : `${businessRegistrationRoutes.details}?${query}`;
}

function firstParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim() ?? "";

  return trimmed.length > 0 ? trimmed : null;
}

export function parseBusinessClassificationParams(
  params: Record<string, string | string[] | undefined>,
): BusinessClassificationDraft {
  const rawCategory = firstParam(params.category);
  const category: BusinessCategory | null =
    rawCategory !== null && isRegistrationBusinessCategory(rawCategory) ? rawCategory : null;

  const rawSubcategory = firstParam(params.subcategory);
  const parsedSubcategory: BusinessSubcategory | null =
    category !== null &&
    rawSubcategory !== null &&
    isRegistrationBusinessSubcategory(rawSubcategory) &&
    isSubcategoryOf(category, rawSubcategory)
      ? rawSubcategory
      : null;

  return {
    category,
    subcategory: parsedSubcategory,
    categoryOther: null,
    subcategoryOther: null,
  };
}
