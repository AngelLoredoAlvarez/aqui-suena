import {
  type BusinessCategory,
  type BusinessSubcategory,
  isBusinessCategory,
  isBusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/categories";
import type { BusinessClassificationDraft } from "@aqui-suena/ui/business-registration/types";

export const businessRegistrationRoutes = {
  category: "/owner/register",
  subcategory: "/owner/register/subcategory",
  details: "/owner/register/details",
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
