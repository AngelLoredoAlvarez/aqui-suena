import {
  BusinessCatalogLoading,
  BusinessCatalogScreen,
  BusinessCatalogSkeleton,
} from "@aqui-suena/ui/business-detail/components/business-catalog-screen";
import { ServiceRow } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import type { BusinessDetailLoader } from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { servicePhoto } from "@aqui-suena/ui/business-detail/utils/format";

export type BusinessServicesScreenProps = {
  businessId: string;
  onOpenService: (serviceId: string) => void;
  load?: BusinessDetailLoader;
};

export function BusinessServicesSkeleton() {
  return <BusinessCatalogSkeleton kind="services" />;
}

export function BusinessServicesLoading() {
  return <BusinessCatalogLoading kind="services" />;
}

export function BusinessServicesScreen({
  businessId,
  onOpenService,
  load,
}: BusinessServicesScreenProps) {
  return (
    <BusinessCatalogScreen
      kind="services"
      businessId={businessId}
      load={load}
      selectItems={(data) => data.services.items}
      getKey={(service) => service.id}
      renderItem={(service, data) => (
        <ServiceRow
          service={service}
          photo={servicePhoto(data.photos.items, data.workEntries.items, service)}
          onPress={() => onOpenService(service.id)}
        />
      )}
    />
  );
}
