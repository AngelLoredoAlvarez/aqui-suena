import { fetchServiceDetail, type ServiceDetailData } from "@aqui-suena/api/client/catalog";
import { useQuery } from "@tanstack/react-query";

export type ServiceDetailLoader = (serviceId: string) => Promise<ServiceDetailData>;

export function useServiceDetail(
  serviceId: string,
  load: ServiceDetailLoader = (id) => fetchServiceDetail(id),
) {
  return useQuery({
    queryKey: ["service-detail", serviceId],
    queryFn: () => load(serviceId),
    enabled: serviceId.length > 0,
    retry: false,
  });
}
