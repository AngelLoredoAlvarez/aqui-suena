import {
  type BusinessCategory,
  type BusinessSubcategory,
  isSubcategoryOf,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  businessCategorySchema,
  businessSubcategorySchema,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import { PAGE_LIMIT_DEFAULT } from "@aqui-suena/api/shared/pagination/page";
import * as v from "valibot";

export const BUSINESS_SEARCH_MATCHES = ["name", "category", "product"] as const;

export type BusinessSearchMatch = (typeof BUSINESS_SEARCH_MATCHES)[number];

export const businessSearchMatchSchema = v.picklist(BUSINESS_SEARCH_MATCHES);

export const businessSearchQuery = v.object({
  q: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(80)), ""),
  category: v.optional(v.nullable(businessCategorySchema)),
  subcategory: v.optional(v.nullable(businessSubcategorySchema)),
  openNow: v.optional(v.boolean(), false),
  delivery: v.optional(v.boolean(), false),
  limit: v.optional(
    v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(50)),
    PAGE_LIMIT_DEFAULT,
  ),
});

export type BusinessSearchQuery = v.InferInput<typeof businessSearchQuery>;

export const businessSearchInput = v.pipe(
  businessSearchQuery,
  v.check(
    (value) =>
      value.subcategory == null ||
      (value.category != null && isSubcategoryOf(value.category, value.subcategory)),
    "subcategory must belong to the category",
  ),
  v.check(
    (value) => value.q.length > 0 || value.category != null || value.subcategory != null,
    "q or a category filter is required",
  ),
);

export type BusinessSearchInput = v.InferOutput<typeof businessSearchInput>;

export type BusinessSearchFilters = {
  category: BusinessCategory | null;
  subcategory: BusinessSubcategory | null;
  openNow: boolean;
  delivery: boolean;
  limit: number;
};

const businessSearchProductSchema = v.object({
  id: v.string(),
  name: v.string(),
  price: v.number(),
});

export const businessSearchItemSchema = v.object({
  id: v.string(),
  name: v.string(),
  category: businessCategorySchema,
  subcategory: v.nullable(businessSubcategorySchema),
  categoryOther: v.nullable(v.string()),
  subcategoryOther: v.nullable(v.string()),
  delivery: v.boolean(),
  plan: v.picklist(["community", "trades", "commerce"]),
  isOpen: v.boolean(),
  opensAt: v.optional(v.string()),
  phone: v.nullable(v.string()),
  address: v.nullable(v.string()),
  logoUrl: v.nullable(v.string()),
  match: businessSearchMatchSchema,
  product: v.nullable(businessSearchProductSchema),
});

export const businessSearchOutput = v.array(businessSearchItemSchema);

export type BusinessSearchProduct = v.InferOutput<typeof businessSearchProductSchema>;
export type BusinessSearchItem = v.InferOutput<typeof businessSearchItemSchema>;
