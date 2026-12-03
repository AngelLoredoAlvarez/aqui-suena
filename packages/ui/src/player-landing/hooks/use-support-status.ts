import { fetchSupportStatus, resolveApiBaseUrl } from "@aqui-suena/api/client";
import { useQuery } from "@tanstack/react-query";

export function useSupportStatus() {
  return useQuery({
    queryKey: ["support-status"],
    queryFn: () => fetchSupportStatus(resolveApiBaseUrl()),
    staleTime: 60_000,
  });
}
