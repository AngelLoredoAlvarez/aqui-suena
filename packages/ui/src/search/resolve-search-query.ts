import {
  ALL_SUBCATEGORIES,
  BUSINESS_CATEGORY_ORDER,
  type BusinessCategory,
  type BusinessSubcategory,
  SUBCATEGORY_ORDER,
} from "@aqui-suena/api/categories";
import type { Dictionary } from "@aqui-suena/ui/i18n/locales";
import type { Filter } from "@aqui-suena/ui/player-landing/components/sidebar/filter-chip";
import { foldSearchTerm } from "@aqui-suena/ui/search/recent-searches";

export type ResolvedSearchQuery = {
  q: string;
  category: BusinessCategory | null;
  subcategory: BusinessSubcategory | null;
};

const SUB_PARENT = new Map<string, BusinessCategory>();

for (const category of BUSINESS_CATEGORY_ORDER) {
  const subcategories = (SUBCATEGORY_ORDER as Partial<Record<BusinessCategory, readonly string[]>>)[
    category
  ];

  for (const subcategory of subcategories ?? []) {
    SUB_PARENT.set(subcategory, category);
  }
}

function categoryLabel(
  term: string,
  dictionary: Pick<Dictionary, "category">,
): { category: BusinessCategory; subcategory: BusinessSubcategory | null } | null {
  const folded = foldSearchTerm(term);

  if (folded.length === 0) return null;

  for (const category of BUSINESS_CATEGORY_ORDER) {
    if (foldSearchTerm(dictionary.category(category)) === folded) {
      return { category, subcategory: null };
    }
  }

  for (const subcategory of ALL_SUBCATEGORIES) {
    if (foldSearchTerm(dictionary.category(subcategory)) !== folded) continue;

    const category = SUB_PARENT.get(subcategory);

    if (category !== undefined) return { category, subcategory };
  }

  return null;
}

export function resolveSearchQuery(
  query: string,
  filter: Filter,
  dictionary: Pick<Dictionary, "category">,
): ResolvedSearchQuery {
  const term = query.trim();
  const label = categoryLabel(term, dictionary);

  if (label !== null) {
    return { q: "", category: label.category, subcategory: label.subcategory };
  }

  const category = filter.startsWith("category:")
    ? (filter.slice("category:".length) as BusinessCategory)
    : null;

  return { q: term, category, subcategory: null };
}
