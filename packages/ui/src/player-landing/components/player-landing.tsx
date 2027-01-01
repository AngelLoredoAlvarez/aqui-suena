import type { AdsCarouselItem } from "@aqui-suena/api/client/ads";
import { defaultStationId } from "@aqui-suena/config";
import { layoutVariantForMedia, pageCanvasWidth } from "@aqui-suena/config/breakpoints";
import { noopTrayBridge, type TrayBridge } from "@aqui-suena/player";
import { AdsCarousel, useAdsCarousel } from "@aqui-suena/ui/ads-carousel";
import {
  LandingHeader,
  LandingHeaderSkeleton,
} from "@aqui-suena/ui/player-landing/components/landing-header";
import { BusinessCardSkeleton } from "@aqui-suena/ui/player-landing/components/sidebar/business-card-skeleton";
import { StationPlayer } from "@aqui-suena/ui/player-landing/components/station-player";
import { useListenerStatus } from "@aqui-suena/ui/player-landing/hooks/use-listener-status";
import { useSupportStatus } from "@aqui-suena/ui/player-landing/hooks/use-support-status";
import { usePlayerInsets } from "@aqui-suena/ui/player-landing/player-insets";
import {
  landingShellTopPadding,
  landingTopPadding,
} from "@aqui-suena/ui/player-landing/utils/player-spacing";
import { selectListenerStatus } from "@aqui-suena/ui/player-landing/utils/select-listener-status";
import { sidebarSkeletonCardCount } from "@aqui-suena/ui/player-landing/utils/skeleton-layout";
import { channelById } from "@aqui-suena/ui/player-landing/utils/test-channels";
import type { RecentSearchStore } from "@aqui-suena/ui/search/recent-searches";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import { playerCardPositionAtom, selectedStationIdAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import { lazy, Suspense, useEffect, useState } from "react";
import { isWeb, useMedia, XStack, YStack } from "tamagui";

const LandingSidebar = lazy(() =>
  import("@aqui-suena/ui/player-landing/components/landing-sidebar").then((module) => ({
    default: module.LandingSidebar,
  })),
);

function SidebarFallback({ width }: { width: number }) {
  return (
    <YStack width={width} shrink={0} minH={0} gap={10} aria-hidden>
      <Skeleton height={48} rounded={999} />
      <XStack gap={8}>
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} width={64} height={34} rounded={999} />
        ))}
      </XStack>
      <Skeleton width={90} height={18} />
      <YStack flex={1} minH={0} gap={10} overflow="hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <BusinessCardSkeleton key={index} />
        ))}
      </YStack>
    </YStack>
  );
}

export function PlayerLanding({
  trayBridge = noopTrayBridge,
  onPositionChange,
  initialPosition,
  recentSearchStore,
  onOpenSearch,
  onOpenAssistant,
  onOpenMenu,
  onSelectBusiness,
  previewAd,
  initialAds,
}: {
  trayBridge?: TrayBridge;
  onPositionChange?: (position: PlayerCardPosition) => void;
  initialPosition?: PlayerCardPosition;
  recentSearchStore?: RecentSearchStore;
  onOpenSearch?: () => void;
  onOpenAssistant?: () => void;
  onOpenMenu?: () => void;
  onSelectBusiness?: (businessId: string) => void;
  previewAd?: { readonly imageUrl: string; readonly alt: string };
  initialAds?: readonly AdsCarouselItem[];
}) {
  const [mounted, setMounted] = useState(false);
  const [selectedStationId, setSelectedStationId] = useAtom(selectedStationIdAtom);
  const [position, setPosition] = useAtom(playerCardPositionAtom);

  useEffect(() => {
    if (initialPosition) {
      setPosition(initialPosition);
    }
  }, [initialPosition, setPosition]);

  const listenerQuery = useListenerStatus(defaultStationId);
  const adsQuery = useAdsCarousel(initialAds);
  const supportStatus = useSupportStatus();
  const assistantEnabled = supportStatus.data?.enabled ?? true;
  const media = useMedia();
  const isCompact = !media.md;
  const isDesktopLayout = media.xl;
  const isWide = media.md;
  const headerVariant = layoutVariantForMedia(media);
  const insets = usePlayerInsets();
  const maxW = pageCanvasWidth(isWide);
  const items = adsQuery.data ?? [];
  const viewportHeight = useViewportHeight();

  const sidebarSkeletonCards = sidebarSkeletonCardCount({
    viewportHeight,
    desktop: isDesktopLayout,
    compact: isCompact,
    insetsTop: insets.top,
    insetsBottom: insets.bottom,
  });

  const listenerState = selectListenerStatus(listenerQuery);
  const channel = channelById(selectedStationId);

  useEffect(() => {
    setMounted(true);
  }, []);

  const player = (
    <StationPlayer
      channel={channel}
      stationName={channel.name}
      listeners={listenerState.status === "success" ? listenerState.data.listeners : null}
      onSelectStation={setSelectedStationId}
      trayBridge={trayBridge}
      onPositionChange={onPositionChange}
    />
  );

  const contentPaddingX = isDesktopLayout ? 24 : 12;

  const skeleton = (
    <YStack
      flex={1}
      width="100%"
      maxW={isWeb ? undefined : maxW}
      className={isWeb ? "app-shell-width app-shell-padding" : undefined}
      minH={isWeb ? "100vh" : undefined}
      mx="auto"
      bg="bg"
      overflow="hidden"
      pt={isWeb ? undefined : insets.top + 8}
      pb={isWeb ? undefined : insets.bottom + 16}
    >
      <LandingHeaderSkeleton />
      <YStack
        flex={1}
        minH={0}
        gap={12}
        className={isWeb ? "landing-skeleton-body" : undefined}
        pt={isWeb ? undefined : landingTopPadding(position, false)}
        flexDirection={position === "top" ? "column-reverse" : "column"}
      >
        <YStack flex={1} minH={0} className={isWeb ? "landing-skeleton-content" : undefined}>
          <XStack
            flex={1}
            minH={0}
            className={isWeb ? "landing-skeleton-row" : undefined}
            gap={isWeb ? undefined : 16}
          >
            <YStack
              className={isWeb ? "landing-skeleton-sidebar" : undefined}
              display={isWeb ? undefined : "none"}
              shrink={0}
              gap={10}
              overflow="hidden"
            >
              <Skeleton height={48} rounded={999} />
              <XStack gap={8}>
                {[0, 1, 2, 3].map((index) => (
                  <Skeleton key={index} width={64} height={34} rounded={999} />
                ))}
              </XStack>
              <Skeleton width={90} height={18} />
              <YStack flex={1} minH={0} gap={10} overflow="hidden">
                {Array.from({ length: sidebarSkeletonCards }, (_, index) => (
                  <BusinessCardSkeleton key={index} />
                ))}
              </YStack>
            </YStack>
            <YStack
              flex={1}
              minW={0}
              minH={0}
              mx={isWeb ? undefined : 12}
              className={isWeb ? "landing-skeleton-carousel" : undefined}
            >
              <AdsCarousel items={items} loading previewAd={previewAd} />
            </YStack>
          </XStack>
        </YStack>
        <YStack mx={isWeb ? undefined : 12} className={isWeb ? "landing-skeleton-dock" : undefined}>
          <Skeleton testID="player-dock-loading" height={102} rounded={24} />
        </YStack>
      </YStack>
    </YStack>
  );

  const landing = (
    <YStack
      testID="landing-root"
      flex={1}
      width="100%"
      maxW={isWeb ? undefined : maxW}
      className={isWeb ? "app-shell-width" : undefined}
      minH={isWeb ? "100vh" : undefined}
      mx="auto"
      bg="bg"
      overflow="hidden"
      pt={landingShellTopPadding(insets.top, isDesktopLayout)}
      pb={insets.bottom + (isCompact ? 16 : 12)}
    >
      <LandingHeader
        variant={headerVariant}
        onOpenSearch={onOpenSearch}
        onOpenAssistant={onOpenAssistant}
        onOpenMenu={onOpenMenu}
        assistantEnabled={assistantEnabled}
      />

      {/* Keep the player mounted; a remount would start a second audio element. */}
      <YStack
        testID="landing-body"
        data-position={position}
        flex={1}
        minH={0}
        gap={12}
        pt={landingTopPadding(position, isDesktopLayout)}
        flexDirection={position === "top" ? "column-reverse" : "column"}
      >
        <YStack testID="landing-content" flex={1} minH={0} px={isCompact ? 0 : contentPaddingX}>
          {isCompact ? (
            <YStack flex={1} minH={0} mx={12} gap={12}>
              <YStack flex={1} minH={0}>
                <AdsCarousel
                  items={items}
                  onOpenBusiness={onSelectBusiness}
                  loading={adsQuery.isPending}
                  previewAd={previewAd}
                />
              </YStack>
            </YStack>
          ) : (
            <XStack flex={1} minH={0} gap={isDesktopLayout ? 20 : 16}>
              <Suspense fallback={<SidebarFallback width={isDesktopLayout ? 380 : 300} />}>
                <LandingSidebar
                  items={items}
                  width={isDesktopLayout ? 380 : 300}
                  recentSearchStore={recentSearchStore}
                  onSelectBusiness={onSelectBusiness}
                  loading={adsQuery.isPending}
                />
              </Suspense>
              <YStack flex={1} minW={0} minH={0}>
                <AdsCarousel
                  items={items}
                  onOpenBusiness={onSelectBusiness}
                  loading={adsQuery.isPending}
                  previewAd={previewAd}
                />
              </YStack>
            </XStack>
          )}
        </YStack>

        {player}
      </YStack>
    </YStack>
  );

  if (process.env.NEXT_PUBLIC_LANDING_STATIC_SHELL === "1") {
    if (!mounted) {
      return (
        <>
          <div className="landing-static-shell landing-static-shell--mobile">{landing}</div>
          <div className="landing-static-shell landing-static-shell--desktop">{skeleton}</div>
        </>
      );
    }

    return (
      <>
        {isWide ? null : (
          <div className="landing-static-shell landing-static-shell--mobile">{landing}</div>
        )}
        <div className="landing-static-shell landing-static-shell--desktop">
          {isWide ? landing : null}
        </div>
      </>
    );
  }

  if (!mounted) {
    return skeleton;
  }

  return landing;
}
