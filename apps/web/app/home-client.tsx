"use client";

import type { AdsCarouselItem } from "@aqui-suena/api/client/ads";
import { useMenuAuthActions } from "@aqui-suena/ui/menu/use-menu-auth-actions";
import { useMenuController } from "@aqui-suena/ui/menu/use-menu-controller";
import { PlayerLanding } from "@aqui-suena/ui/player-landing";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import {
  loadPersistedPlayerCardPosition,
  savePersistedPlayerCardPosition,
} from "@aqui-suena/ui/state";
import type { LandingPreviewAd } from "@aqui-suena/web/app/landing-preview";
import { LazyMenuDialog } from "@aqui-suena/web/app/lazy-menu-dialog";
import { trayBridge } from "@aqui-suena/web/app/tray-bridge";
import { useResponsive } from "@aqui-suena/web/app/use-responsive";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export function HomeClient({
  previewAd,
  initialAds,
}: {
  previewAd?: LandingPreviewAd;
  initialAds?: readonly AdsCarouselItem[];
}) {
  const router = useRouter();
  const { isWide } = useResponsive();
  const [initialPosition, setInitialPosition] = useState<PlayerCardPosition | undefined>(undefined);

  const navigate = useCallback((path: string) => router.push(path), [router]);

  const menu = useMenuController({
    isOverlay: isWide,
    pathname: "/",
    onNavigate: navigate,
  });

  const menuAuth = useMenuAuthActions({ push: navigate, close: menu.close });

  useEffect(() => {
    const persistedPosition = loadPersistedPlayerCardPosition(window.localStorage);

    if (persistedPosition) {
      setInitialPosition(persistedPosition);
    }
  }, []);

  const handlePositionChange = useCallback((next: PlayerCardPosition) => {
    savePersistedPlayerCardPosition(window.localStorage, next);
  }, []);

  const handleOpenSearch = useCallback(() => {
    router.push("/search");
  }, [router]);

  const handleOpenAssistant = useCallback(() => {
    router.push("/assistant");
  }, [router]);

  const handleSelectBusiness = useCallback(
    (businessId: string) => {
      router.push(`/business?id=${encodeURIComponent(businessId)}`);
    },
    [router],
  );

  return (
    <>
      <PlayerLanding
        previewAd={previewAd}
        initialAds={initialAds}
        trayBridge={trayBridge}
        onPositionChange={handlePositionChange}
        initialPosition={initialPosition}
        recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
        onOpenSearch={handleOpenSearch}
        onOpenAssistant={handleOpenAssistant}
        onOpenMenu={menu.toggle}
        onSelectBusiness={handleSelectBusiness}
      />
      {isWide && menu.open ? (
        <LazyMenuDialog
          authenticated={menuAuth.authenticated}
          onClose={menu.close}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onMyBusinesses={menuAuth.onMyBusinesses}
          onSignOut={menuAuth.onSignOut}
          onReport={() => {
            menu.close();
            router.push("/report");
          }}
        />
      ) : null}
    </>
  );
}
