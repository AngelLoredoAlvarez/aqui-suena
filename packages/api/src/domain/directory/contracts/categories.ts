// Fixed business taxonomy from the product design. This module is the single
// source of truth for the API, the database slugs and the UI labels.

export const BUSINESS_CATEGORY_ORDER = [
  "food",
  "health",
  "auto-parts",
  "hardware",
  "computing",
  "clothing",
  "beauty",
  "trades",
  "professional",
  "other",
] as const;

export const HEALTH_SUBCATEGORY_ORDER = ["dentist"] as const;

export const TRADE_SUBCATEGORY_ORDER = [
  "electrician",
  "plumber",
  "mason",
  "carpenter",
  "painter",
  "welder",
  "locksmith",
  "hvac",
  "gardener",
  "mechanic",
  "cleaning",
  "laundry",
  "pest-control",
  "other-trade",
] as const;

export const PROFESSIONAL_SUBCATEGORY_ORDER = [
  "lawyer",
  "accountant",
  "notary",
  "paperwork-agent",
  "tax-advisor",
  "insurance-advisor",
  "real-estate-advisor",
  "financial-advisor",
  "business-consultant",
  "labor-advisor",
  "appraiser",
  "foreign-trade",
  "other-professional",
] as const;

export const ALL_SUBCATEGORIES = [
  ...HEALTH_SUBCATEGORY_ORDER,
  ...TRADE_SUBCATEGORY_ORDER,
  ...PROFESSIONAL_SUBCATEGORY_ORDER,
] as const;

export const BUSINESS_CATEGORIES = BUSINESS_CATEGORY_ORDER;

export const SUBCATEGORY_ORDER = {
  health: HEALTH_SUBCATEGORY_ORDER,
  trades: TRADE_SUBCATEGORY_ORDER,
  professional: PROFESSIONAL_SUBCATEGORY_ORDER,
} as const;

export const CATEGORIES_REQUIRING_SUBCATEGORY = ["trades", "professional"] as const;

export const OTHER_SUBCATEGORY = {
  trades: "other-trade",
  professional: "other-professional",
} as const;

export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];
export type BusinessSubcategory = (typeof ALL_SUBCATEGORIES)[number];

export type BusinessClassification = {
  category: BusinessCategory;
  subcategory: BusinessSubcategory | null;
  categoryOther: string | null;
  subcategoryOther: string | null;
};

const CATEGORY_SET: ReadonlySet<string> = new Set(BUSINESS_CATEGORIES);
const SUBCATEGORY_SET: ReadonlySet<string> = new Set(ALL_SUBCATEGORIES);
const REQUIRED_SUBCATEGORY_SET: ReadonlySet<string> = new Set(CATEGORIES_REQUIRING_SUBCATEGORY);
const OTHER_SUBCATEGORY_SET: ReadonlySet<string> = new Set(Object.values(OTHER_SUBCATEGORY));

export function isBusinessCategory(value: unknown): value is BusinessCategory {
  return typeof value === "string" && CATEGORY_SET.has(value);
}

export function isBusinessSubcategory(value: unknown): value is BusinessSubcategory {
  return typeof value === "string" && SUBCATEGORY_SET.has(value);
}

export function isOtherSubcategory(value: string): boolean {
  return OTHER_SUBCATEGORY_SET.has(value);
}

export function subcategoriesFor(category: BusinessCategory): readonly BusinessSubcategory[] {
  return SUBCATEGORY_ORDER[category as keyof typeof SUBCATEGORY_ORDER] ?? [];
}

export function isSubcategoryOf(
  category: BusinessCategory,
  subcategory: BusinessSubcategory,
): boolean {
  return subcategoriesFor(category).includes(subcategory);
}

export function requiresSubcategory(category: BusinessCategory): boolean {
  return REQUIRED_SUBCATEGORY_SET.has(category);
}

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/** Returns the first inconsistency in a classification, or `null` when valid. */
export function classificationProblem(input: {
  category: BusinessCategory;
  subcategory?: BusinessSubcategory | null;
  categoryOther?: string | null;
  subcategoryOther?: string | null;
}): string | null {
  const { category } = input;
  const subcategory = input.subcategory ?? null;
  const categoryOther = input.categoryOther ?? null;
  const subcategoryOther = input.subcategoryOther ?? null;

  if (subcategory !== null && !subcategoriesFor(category).includes(subcategory)) {
    return `${category} does not accept the subcategory ${subcategory}`;
  }

  if (requiresSubcategory(category) && subcategory === null) {
    return `${category} requires a subcategory`;
  }

  if (category === "other") {
    if (!hasText(categoryOther)) {
      return "the other category requires its free text";
    }
  } else if (categoryOther !== null) {
    return `${category} does not accept a free-text category`;
  }

  if (subcategory !== null && isOtherSubcategory(subcategory)) {
    if (!hasText(subcategoryOther)) {
      return `${subcategory} requires its free text`;
    }
  } else if (subcategoryOther !== null) {
    return "a free-text subcategory only belongs to the other subcategories";
  }

  return null;
}
