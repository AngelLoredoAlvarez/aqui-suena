import {
  type BusinessCategory,
  type BusinessSubcategory,
  isBusinessCategory,
  isBusinessSubcategory,
  isOtherSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
} from "@aqui-suena/ui/business-registration/types";

export const businessRegistrationRoutes = {
  category: "/owner/register",
  subcategory: "/owner/register/subcategory",
  details: "/owner/register/details",
  plan: "/owner/register/plan",
  planCompare: "/owner/register/plan/compare",
} as const;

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
        categoryOther: classification.categoryOther ?? null,
        subcategoryOther: classification.subcategoryOther ?? null,
      });
    }

    return businessRegistrationRoutes.details;
  }

  if (normalized === businessRegistrationRoutes.planCompare) {
    return businessRegistrationRoutes.plan;
  }

  return null;
}

export function businessRegistrationResumePath(
  classification: BusinessClassificationDraft,
  details?: BusinessDetailsDraft,
): string {
  const { category } = classification;

  if (category === null) {
    return businessRegistrationRoutes.category;
  }

  if (category === "trades" || category === "professional") {
    const subcategory = classification.subcategory;

    const complete =
      subcategory !== null &&
      isSubcategoryOf(category, subcategory) &&
      (!isOtherSubcategory(subcategory) ||
        (classification.subcategoryOther?.trim().length ?? 0) > 0);

    if (!complete) {
      return businessSubcategoryPath(category);
    }
  }

  if (category === "other" && (classification.categoryOther?.trim().length ?? 0) === 0) {
    return businessRegistrationRoutes.category;
  }

  if (details !== undefined && Object.keys(validateBusinessDetails(details)).length === 0) {
    return businessRegistrationRoutes.plan;
  }

  return businessDetailsPath(classification);
}

export function businessDetailsPath(selection: BusinessClassificationDraft): string {
  const params = new URLSearchParams();

  appendParam(params, "category", selection.category);
  appendParam(params, "subcategory", selection.subcategory);
  appendParam(params, "categoryOther", selection.categoryOther);
  appendParam(params, "subcategoryOther", selection.subcategoryOther);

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
    rawCategory !== null && isBusinessCategory(rawCategory) ? rawCategory : null;

  const rawSubcategory = firstParam(params.subcategory);
  const parsedSubcategory: BusinessSubcategory | null =
    category !== null &&
    rawSubcategory !== null &&
    isBusinessSubcategory(rawSubcategory) &&
    isSubcategoryOf(category, rawSubcategory)
      ? rawSubcategory
      : null;

  return {
    category,
    subcategory: parsedSubcategory,
    categoryOther: firstParam(params.categoryOther),
    subcategoryOther: firstParam(params.subcategoryOther),
  };
}
