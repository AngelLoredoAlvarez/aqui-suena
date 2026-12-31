import { resolveApiBaseUrl } from "@aqui-suena/api/client/core";
import { fetchSpotStatus } from "@aqui-suena/api/client/spots";
import { useQuery } from "@tanstack/react-query";

export function useSpotStatus(enabled = true) {
  return useQuery({
    queryKey: ["spot-status"],
    queryFn: () => fetchSpotStatus(resolveApiBaseUrl()),
    staleTime: 60_000,
    enabled,
  });
}
