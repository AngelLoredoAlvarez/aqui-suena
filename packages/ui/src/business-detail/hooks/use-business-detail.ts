import { type BusinessDetailData, fetchBusinessDetail } from "@aqui-suena/api/client/directory";
import { useQuery } from "@tanstack/react-query";

export type BusinessDetailLoader = (businessId: string) => Promise<BusinessDetailData>;

export function useBusinessDetail(
  businessId: string,
  load: BusinessDetailLoader = (id) => fetchBusinessDetail(id),
) {
  return useQuery({
    queryKey: ["business-detail", businessId],
    queryFn: () => load(businessId),
    enabled: businessId.length > 0,
    retry: false,
  });
}
