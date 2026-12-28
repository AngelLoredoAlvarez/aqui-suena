import type { BusinessSearchItem } from "@aqui-suena/api/client/directory";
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
  isError,
}: {
  dictionary: Pick<
    Dictionary,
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
  isError: boolean;
}): string {
  if (isError) return dictionary.searchError;

  if (results.length === 0) return dictionary.searchNoResults;

  const source =
    categoryLabel === null
      ? searchSourceLabel(results, dictionary)
      : dictionary.searchCategory(categoryLabel);

  return `${dictionary.searchResults(results.length)} · ${source} · ${dictionary.paidPlansFirst}`;
}
