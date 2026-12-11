"use client";

import { createMenuAuthActions, MenuDialog, useMenuController } from "@aqui-suena/ui/menu";
import { PlayerLanding } from "@aqui-suena/ui/player-landing";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import {
  loadPersistedPlayerCardPosition,
  savePersistedPlayerCardPosition,
} from "@aqui-suena/ui/state";
import { trayBridge } from "@aqui-suena/web/app/tray-bridge";
import { useViewportAtLeast } from "@aqui-suena/web/app/use-viewport-at-least";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const isWide = useViewportAtLeast(768);
  const [initialPosition, setInitialPosition] = useState<PlayerCardPosition | undefined>(undefined);

  const navigate = useCallback((path: string) => router.push(path), [router]);

  const menu = useMenuController({
    isOverlay: isWide === true,
    pathname: "/",
    onNavigate: navigate,
  });

  const menuAuth = createMenuAuthActions({ push: navigate, close: menu.close });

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
        trayBridge={trayBridge}
        onPositionChange={handlePositionChange}
        initialPosition={initialPosition}
        recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
        onOpenSearch={handleOpenSearch}
        onOpenAssistant={handleOpenAssistant}
        onOpenMenu={menu.toggle}
        onSelectBusiness={handleSelectBusiness}
      />
      {isWide === true && menu.open ? (
        <MenuDialog
          onClose={menu.close}
          onCreateAccount={menuAuth.onCreateAccount}
          onLogin={menuAuth.onLogin}
          onReport={() => {
            menu.close();
            router.push("/report");
          }}
        />
      ) : null}
    </>
  );
}
