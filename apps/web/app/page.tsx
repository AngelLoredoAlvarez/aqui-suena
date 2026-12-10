"use client";

import { PlayerLanding } from "@aqui-suena/ui/player-landing";
import type { PlayerCardPosition } from "@aqui-suena/ui/state";
import {
  loadPersistedPlayerCardPosition,
  savePersistedPlayerCardPosition,
} from "@aqui-suena/ui/state";
import { trayBridge } from "@aqui-suena/web/app/tray-bridge";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [initialPosition, setInitialPosition] = useState<PlayerCardPosition | undefined>(undefined);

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
    <PlayerLanding
      trayBridge={trayBridge}
      onPositionChange={handlePositionChange}
      initialPosition={initialPosition}
      recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
      onOpenSearch={handleOpenSearch}
      onOpenAssistant={handleOpenAssistant}
      onSelectBusiness={handleSelectBusiness}
    />
  );
}
