import {
  type BusinessSearchItem,
  type BusinessSearchQuery,
  fetchBusinessSearch,
  resolveApiBaseUrl,
} from "@aqui-suena/api/client";
import { useQuery } from "@tanstack/react-query";

export type { BusinessSearchItem, BusinessSearchQuery };

export function useBusinessSearch(query: BusinessSearchQuery, options: { enabled?: boolean } = {}) {
  const hasTerm = (query.q ?? "").trim().length > 0;
  const hasFilter = query.category != null || query.subcategory != null;
  const enabled = (options.enabled ?? true) && (hasTerm || hasFilter);

  return useQuery({
    queryKey: ["business-search", query],
    queryFn: () => fetchBusinessSearch(query, resolveApiBaseUrl()),
    enabled,
  });
}
