import { resolveApiBaseUrl } from "@aqui-suena/api/client/core";
import type { BusinessSearchQuery } from "@aqui-suena/api/client/directory";
import { fetchBusinessSearch } from "@aqui-suena/api/client/directory";
import { useQuery } from "@tanstack/react-query";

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
