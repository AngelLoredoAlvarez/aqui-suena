import {
  CatalogDetailError,
  CatalogDetailLoading,
  CatalogDetailSkeleton,
  catalogDetailContentTopPadding,
} from "@aqui-suena/ui/catalog-detail/components/catalog-detail-screen";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import {
  type ServiceDetailVariant,
  ServiceDetailView,
} from "@aqui-suena/ui/service-detail/components/service-detail-view";
import {
  type ServiceDetailLoader,
  useServiceDetail,
} from "@aqui-suena/ui/service-detail/hooks/use-service-detail";
import { useMedia, YStack } from "tamagui";

export type ServiceDetailScreenProps = {
  serviceId: string;
  variant: ServiceDetailVariant;
  onBack?: () => void;
  load?: ServiceDetailLoader;
};

export function serviceDetailContentTopPadding({
  variant,
  isXl,
}: {
  variant: ServiceDetailVariant;
  isXl: boolean;
}): number {
  return catalogDetailContentTopPadding({ variant, isXl });
}

export function ServiceDetailSkeleton({ variant }: { variant: ServiceDetailVariant }) {
  return <CatalogDetailSkeleton variant={variant} testIDPrefix="service-detail" />;
}

export function ServiceDetailLoading({ variant }: { variant: ServiceDetailVariant }) {
  return <CatalogDetailLoading variant={variant} testIDPrefix="service-detail" />;
}

export function ServiceDetailScreen({
  serviceId,
  variant,
  onBack,
  load,
}: ServiceDetailScreenProps) {
  const isXl = useMedia().xl;
  const query = useServiceDetail(serviceId, load);
  const contentTopPadding = serviceDetailContentTopPadding({ variant, isXl });

  if (query.isPending) {
    return <ServiceDetailLoading variant={variant} />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <CatalogDetailError
        variant={variant}
        testIDPrefix="service-detail"
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
        <ServiceDetailView
          variant={variant}
          service={query.data.service}
          business={query.data.business}
          photos={query.data.photos}
          workEntries={query.data.workEntries}
          onBack={onBack}
        />
      </PlayerDockLayout>
    </YStack>
  );
}
