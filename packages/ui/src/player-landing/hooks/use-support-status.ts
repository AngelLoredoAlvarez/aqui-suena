import { resolveApiBaseUrl } from "@aqui-suena/api/client/core";
import { fetchSupportStatus } from "@aqui-suena/api/client/support-status";
import { useQuery } from "@tanstack/react-query";

export function useSupportStatus() {
  return useQuery({
    queryKey: ["support-status"],
    queryFn: () => fetchSupportStatus(resolveApiBaseUrl()),
    staleTime: 60_000,
  });
}
