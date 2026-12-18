import {
  BusinessCatalogLoading,
  BusinessCatalogScreen,
  BusinessCatalogSkeleton,
} from "@aqui-suena/ui/business-detail/components/business-catalog-screen";
import { ServiceRow } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import type { BusinessDetailLoader } from "@aqui-suena/ui/business-detail/hooks/use-business-detail";

export type BusinessServicesScreenProps = {
  businessId: string;
  load?: BusinessDetailLoader;
};

export function BusinessServicesSkeleton() {
  return <BusinessCatalogSkeleton kind="services" />;
}

export function BusinessServicesLoading() {
  return <BusinessCatalogLoading kind="services" />;
}

export function BusinessServicesScreen({ businessId, load }: BusinessServicesScreenProps) {
  return (
    <BusinessCatalogScreen
      kind="services"
      businessId={businessId}
      load={load}
      selectItems={(data) => data.services.items}
      getKey={(service) => service.id}
      renderItem={(service) => <ServiceRow service={service} />}
    />
  );
}
