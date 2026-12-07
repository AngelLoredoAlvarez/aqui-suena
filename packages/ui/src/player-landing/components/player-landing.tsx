import { defaultStationId } from "@aqui-suena/config";
import { noopTrayBridge, type TrayBridge } from "@aqui-suena/player";
import { AdsCarousel, useAdsCarousel } from "@aqui-suena/ui/ads-carousel";
import {
  LandingHeader,
  LandingHeaderSkeleton,
} from "@aqui-suena/ui/player-landing/components/landing-header";
import { LandingSidebar } from "@aqui-suena/ui/player-landing/components/landing-sidebar";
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
import { channelById } from "@aqui-suena/ui/player-landing/utils/test-channels";
import type { RecentSearchStore } from "@aqui-suena/ui/search/recent-searches";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import { playerCardPositionAtom, selectedStationIdAtom } from "@aqui-suena/ui/state";
import { useAtom } from "jotai";
import { useEffect, useState } from "react";
import { isWeb, Theme, useMedia, XStack, YStack } from "tamagui";

export type LandingScheme = "noche" | "brasa";

export function PlayerLanding({
  scheme = "noche",
  trayBridge = noopTrayBridge,
  onPositionChange,
  onSchemeChange,
  initialPosition,
  recentSearchStore,
  onOpenSearch,
  onOpenAssistant,
  onSelectBusiness,
}: {
  scheme?: LandingScheme;
  trayBridge?: TrayBridge;
  onPositionChange?: (position: PlayerCardPosition) => void;
  onSchemeChange?: (scheme: LandingScheme) => void;
  initialPosition?: PlayerCardPosition;
  recentSearchStore?: RecentSearchStore;
  onOpenSearch?: () => void;
  onOpenAssistant?: () => void;
  onSelectBusiness?: (businessId: string) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [activeScheme, setActiveScheme] = useState<LandingScheme>(scheme);
  const [selectedStationId, setSelectedStationId] = useAtom(selectedStationIdAtom);
  const [position, setPosition] = useAtom(playerCardPositionAtom);

  useEffect(() => {
    if (initialPosition) {
      setPosition(initialPosition);
    }
  }, [initialPosition, setPosition]);

  useEffect(() => {
    setActiveScheme(scheme);
  }, [scheme]);

  const listenerQuery = useListenerStatus(defaultStationId);
  const adsQuery = useAdsCarousel();
  const supportStatus = useSupportStatus();
  const assistantEnabled = supportStatus.data?.enabled ?? true;
  const media = useMedia();
  const isMobile = !media.md;
  const isWebLayout = media.xl;
  const isWide = media.md;
  const insets = usePlayerInsets();
  const maxW = isWide ? 1440 : 390;
  const items = adsQuery.data ?? [];

  const listenerState = selectListenerStatus(listenerQuery);
  const channel = channelById(selectedStationId);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = (): void => {
    const next = activeScheme === "noche" ? "brasa" : "noche";

    setActiveScheme(next);
    onSchemeChange?.(next);
  };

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

  let headerVariant: "mobile" | "tablet" | "web" = "mobile";

  if (isWebLayout) {
    headerVariant = "web";
  } else if (isWide) {
    headerVariant = "tablet";
  }

  const contentPaddingX = isWebLayout ? 24 : 12;

  if (!mounted) {
    return (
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
                  {[0, 1, 2, 3, 4, 5].map((index) => (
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
                <AdsCarousel items={items} loading />
              </YStack>
            </XStack>
          </YStack>
          <YStack
            mx={isWeb ? undefined : 12}
            className={isWeb ? "landing-skeleton-dock" : undefined}
          >
            <Skeleton testID="player-dock-loading" height={102} rounded={24} />
          </YStack>
        </YStack>
      </YStack>
    );
  }

  return (
    <Theme name={activeScheme}>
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
        pt={landingShellTopPadding(insets.top, isWebLayout)}
        pb={insets.bottom + (isMobile ? 16 : 12)}
      >
        <LandingHeader
          variant={headerVariant}
          onToggleTheme={toggleTheme}
          onOpenSearch={onOpenSearch}
          onOpenAssistant={onOpenAssistant}
          assistantEnabled={assistantEnabled}
        />

        {/* Keep the player mounted; a remount would start a second audio element. */}
        <YStack
          testID="landing-body"
          data-position={position}
          flex={1}
          minH={0}
          gap={12}
          pt={landingTopPadding(position, isWebLayout)}
          flexDirection={position === "top" ? "column-reverse" : "column"}
        >
          <YStack testID="landing-content" flex={1} minH={0} px={isMobile ? 0 : contentPaddingX}>
            {isMobile ? (
              <YStack flex={1} minH={0} mx={12} gap={12}>
                <YStack flex={1} minH={0}>
                  <AdsCarousel
                    items={items}
                    onOpenBusiness={onSelectBusiness}
                    loading={adsQuery.isPending}
                  />
                </YStack>
              </YStack>
            ) : (
              <XStack flex={1} minH={0} gap={isWebLayout ? 20 : 16}>
                <LandingSidebar
                  items={items}
                  width={isWebLayout ? 380 : 300}
                  recentSearchStore={recentSearchStore}
                  onSelectBusiness={onSelectBusiness}
                  loading={adsQuery.isPending}
                />
                <YStack flex={1} minW={0} minH={0}>
                  <AdsCarousel
                    items={items}
                    onOpenBusiness={onSelectBusiness}
                    loading={adsQuery.isPending}
                  />
                </YStack>
              </XStack>
            )}
          </YStack>

          {player}
        </YStack>
      </YStack>
    </Theme>
  );
}
