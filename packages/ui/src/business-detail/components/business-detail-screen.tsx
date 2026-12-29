import { businessCoverHeight } from "@aqui-suena/ui/business-detail/components/business-cover";
import {
  type BusinessDetailVariant,
  BusinessDetailView,
} from "@aqui-suena/ui/business-detail/components/business-detail-view";
import { businessLogoSize } from "@aqui-suena/ui/business-detail/components/business-logo";
import {
  type BusinessDetailLoader,
  useBusinessDetail,
} from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { Button, Text, useMedia, XStack, YStack } from "tamagui";

export type BusinessDetailScreenProps = {
  businessId: string;
  variant: BusinessDetailVariant;
  onBack?: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenService: (serviceId: string) => void;
  onOpenProducts?: () => void;
  onOpenServices?: () => void;
  onReport?: () => void;
  load?: BusinessDetailLoader;
};

export function businessDetailContentTopPadding({
  variant,
  isXl,
  viewportHeight,
}: {
  variant: BusinessDetailVariant;
  isXl: boolean;
  viewportHeight: number;
}): number {
  if (variant === "mobile") {
    return 8;
  }

  const compact = isXl && viewportHeight > 0 && viewportHeight < 840;
  const spacious = isXl && !compact;

  return spacious ? 20 : 12;
}

export function BusinessDetailSkeleton({ variant }: { variant: BusinessDetailVariant }) {
  const media = useMedia();
  const viewportHeight = useViewportHeight();
  const isXl = media.xl;
  const compact = variant === "web" && isXl && viewportHeight > 0 && viewportHeight < 840;
  const spacious = isXl && !compact;
  const logoSize = businessLogoSize({ variant, spacious });
  const coverHeight = businessCoverHeight({ variant: "web", spacious });
  const cardPadding = spacious ? 20 : 16;
  const contentGap = spacious ? 10 : 8;
  const layoutGap = spacious ? 20 : 12;
  const layoutPaddingX = spacious ? 24 : 12;

  if (variant === "web") {
    return (
      <YStack
        testID="business-detail-loading"
        flex={1}
        minH={0}
        bg="bg"
        gap={layoutGap}
        px={layoutPaddingX}
      >
        <XStack flex={1} minH={0} gap={layoutGap}>
          <YStack
            testID="business-detail-skeleton-card"
            width={isXl ? 480 : 380}
            shrink={0}
            self="stretch"
            gap={contentGap}
            p={cardPadding}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <Skeleton testID="business-detail-cover-skeleton" height={coverHeight} rounded={18} />
            <XStack gap={12} items="center">
              <Skeleton width={logoSize} height={logoSize} rounded={logoSize >= 88 ? 24 : 20} />
              <YStack flex={1} minW={0} gap={6}>
                <Skeleton width="75%" height={22} />
                <XStack gap={6} flexWrap="wrap">
                  <Skeleton width={70} height={24} rounded={999} />
                  <Skeleton width={110} height={24} rounded={999} />
                </XStack>
              </YStack>
            </XStack>
            <YStack flex={1} minH={0} gap={contentGap} overflow="hidden">
              {[0, 1, 2].map((row) => (
                <YStack key={row} gap={6} py={8}>
                  <Skeleton width={64} height={10} />
                  <Skeleton width="80%" height={14} />
                </YStack>
              ))}
            </YStack>
            <XStack gap={8} shrink={0}>
              {[0, 1, 2].map((action) => (
                <YStack key={action} flex={1}>
                  <Skeleton height={56} rounded={18} />
                </YStack>
              ))}
            </XStack>
          </YStack>
          <YStack
            flex={1}
            minW={0}
            p={cardPadding}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            gap={12}
            overflow="hidden"
          >
            <Skeleton width={90} height={16} />
            <YStack flex={1} minH={0} gap={12} overflow="hidden">
              {[0, 1, 2, 3].map((row) => (
                <XStack key={row} gap={12} items="center">
                  <Skeleton width={56} height={56} rounded={14} />
                  <YStack flex={1} minW={0} gap={6}>
                    <Skeleton width="60%" height={13} />
                    <Skeleton width="30%" height={11} />
                  </YStack>
                </XStack>
              ))}
            </YStack>
          </YStack>
        </XStack>
      </YStack>
    );
  }

  return (
    <YStack testID="business-detail-loading" flex={1} minH={0} bg="bg" px={12}>
      <YStack
        testID="business-detail-skeleton-card"
        flex={1}
        minH={0}
        gap={10}
        pt={10}
        px={16}
        pb={16}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        overflow="hidden"
      >
        <YStack self="center">
          <Skeleton width={40} height={5} rounded={9} />
        </YStack>
        <Skeleton
          testID="business-detail-cover-skeleton"
          height={businessCoverHeight({ variant: "mobile", spacious: false })}
          rounded={18}
        />
        <XStack gap={12} items="center">
          <Skeleton width={logoSize} height={logoSize} rounded={20} />
          <YStack flex={1} minW={0} gap={6}>
            <Skeleton width="75%" height={22} />
            <XStack gap={6} flexWrap="wrap">
              <Skeleton width={70} height={24} rounded={999} />
              <Skeleton width={110} height={24} rounded={999} />
            </XStack>
          </YStack>
        </XStack>
        <YStack flex={1} minH={0} overflow="hidden">
          {[0, 1, 2].map((row) => (
            <YStack key={row} gap={6} py={8}>
              <Skeleton width={64} height={10} />
              <Skeleton width="75%" height={14} />
            </YStack>
          ))}
        </YStack>
        <XStack gap={8} shrink={0}>
          {[0, 1, 2].map((action) => (
            <YStack key={action} flex={1}>
              <Skeleton height={56} rounded={18} />
            </YStack>
          ))}
        </XStack>
      </YStack>
    </YStack>
  );
}

export function BusinessDetailLoading({ variant }: { variant: BusinessDetailVariant }) {
  const media = useMedia();
  const viewportHeight = useViewportHeight();

  const contentTopPadding = businessDetailContentTopPadding({
    variant,
    isXl: media.xl,
    viewportHeight,
  });

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "web" ? 12 : 16}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
        <BusinessDetailSkeleton variant={variant} />
      </PlayerDockLayout>
    </YStack>
  );
}

export function BusinessDetailScreen({
  businessId,
  variant,
  onBack,
  onOpenProduct,
  onOpenService,
  onOpenProducts,
  onOpenServices,
  onReport,
  load,
}: BusinessDetailScreenProps) {
  const { dictionary } = useLocale();
  const media = useMedia();
  const viewportHeight = useViewportHeight();
  const query = useBusinessDetail(businessId, load);
  const isWideVariant = variant === "web";

  const contentTopPadding = businessDetailContentTopPadding({
    variant,
    isXl: media.xl,
    viewportHeight,
  });
  const player = <PersistentPlayer />;

  if (query.isPending) {
    return <BusinessDetailLoading variant={variant} />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg" pb={isWideVariant ? 12 : 16}>
        <PlayerDockLayout contentTopPadding={contentTopPadding} player={player}>
          <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
            <Text testID="business-detail-error" role="alert" color="error" fontSize={14}>
              {dictionary.detailError}
            </Text>
            <Button
              testID="business-detail-retry"
              type="button"
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              minH={40}
              px={16}
              onPress={() => void query.refetch()}
            >
              <Text color="text" fontWeight="700" fontSize={13}>
                {dictionary.retry}
              </Text>
            </Button>
          </YStack>
        </PlayerDockLayout>
      </YStack>
    );
  }

  return (
    <YStack flex={1} minH={0} bg="bg" pb={isWideVariant ? 12 : 16}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={player}>
        <YStack flex={1} minH={0}>
          <BusinessDetailView
            variant={variant}
            business={query.data.business}
            hours={query.data.hours}
            products={query.data.products.items}
            services={query.data.services.items}
            photos={query.data.photos.items}
            workEntries={query.data.workEntries.items}
            onBack={onBack}
            onOpenProduct={onOpenProduct}
            onOpenService={onOpenService}
            onOpenProducts={onOpenProducts}
            onOpenServices={onOpenServices}
            onReport={onReport}
          />
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
