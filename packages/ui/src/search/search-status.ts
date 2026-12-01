import type { BusinessSearchItem } from "@aqui-suena/api/client";
import type { Dictionary } from "@aqui-suena/ui/i18n/locales";

export function searchSourceLabel(
  results: readonly BusinessSearchItem[],
  dictionary: Pick<
    Dictionary,
    "searchSourceName" | "searchSourceProduct" | "searchSourceCategory" | "searchSourceMixed"
  >,
): string {
  if (results.every((item) => item.match === "name")) return dictionary.searchSourceName;

  if (results.every((item) => item.match === "product")) return dictionary.searchSourceProduct;

  if (results.every((item) => item.match === "category")) return dictionary.searchSourceCategory;

  return dictionary.searchSourceMixed;
}

export function buildSearchStatus({
  dictionary,
  results,
  categoryLabel = null,
  waiting,
  isPending,
  isError,
}: {
  dictionary: Pick<
    Dictionary,
    | "searching"
    | "searchError"
    | "searchNoResults"
    | "searchResults"
    | "searchCategory"
    | "paidPlansFirst"
    | "searchSourceName"
    | "searchSourceProduct"
    | "searchSourceCategory"
    | "searchSourceMixed"
  >;
  results: readonly BusinessSearchItem[];
  categoryLabel?: string | null;
  waiting: boolean;
  isPending: boolean;
  isError: boolean;
}): string {
  if (waiting || isPending) return dictionary.searching;

  if (isError) return dictionary.searchError;

  if (results.length === 0) return dictionary.searchNoResults;

  const source =
    categoryLabel === null
      ? searchSourceLabel(results, dictionary)
      : dictionary.searchCategory(categoryLabel);

  return `${dictionary.searchResults(results.length)} · ${source} · ${dictionary.paidPlansFirst}`;
}
