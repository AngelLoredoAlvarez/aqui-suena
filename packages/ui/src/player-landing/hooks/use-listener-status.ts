import { getListenerStatus } from "@aqui-suena/api/client/listener";
import { useQuery } from "@tanstack/react-query";

// Shared listener-status query: web and native render the same
// pending / error / data states from one fetcher.
export function useListenerStatus(stationId: string) {
  return useQuery({
    queryKey: ["listener-status", stationId],
    queryFn: () => getListenerStatus(stationId),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}
