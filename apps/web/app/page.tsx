"use client";

import { PlayerLanding, reportContentRoute } from "@aqui-suena/ui";
import type { PlayerCardPosition, ThemePreference } from "@aqui-suena/ui/state";
import {
  loadPersistedPlayerCardPosition,
  loadPersistedTheme,
  savePersistedPlayerCardPosition,
  savePersistedTheme,
} from "@aqui-suena/ui/state";
import { trayBridge } from "@aqui-suena/web/app/tray-bridge";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [initialPosition, setInitialPosition] = useState<PlayerCardPosition | undefined>(undefined);
  const [initialScheme, setInitialScheme] = useState<ThemePreference | undefined>(undefined);

  useEffect(() => {
    const persistedPosition = loadPersistedPlayerCardPosition(window.localStorage);

    if (persistedPosition) {
      setInitialPosition(persistedPosition);
    }

    const persistedTheme = loadPersistedTheme(window.localStorage);

    if (persistedTheme) {
      setInitialScheme(persistedTheme);
    }
  }, []);

  const handlePositionChange = useCallback((next: PlayerCardPosition) => {
    savePersistedPlayerCardPosition(window.localStorage, next);
  }, []);

  const handleSchemeChange = useCallback((next: ThemePreference) => {
    savePersistedTheme(window.localStorage, next);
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

  const handleOpenReport = useCallback(
    (businessId: string | null) => {
      router.push(
        businessId === null
          ? "/report"
          : reportContentRoute({ targetType: "business", targetId: businessId }),
      );
    },
    [router],
  );

  return (
    <PlayerLanding
      scheme={initialScheme ?? "noche"}
      trayBridge={trayBridge}
      onPositionChange={handlePositionChange}
      onSchemeChange={handleSchemeChange}
      initialPosition={initialPosition}
      recentSearchStore={typeof window === "undefined" ? undefined : window.localStorage}
      onOpenSearch={handleOpenSearch}
      onOpenAssistant={handleOpenAssistant}
      onSelectBusiness={handleSelectBusiness}
      onOpenReport={handleOpenReport}
    />
  );
}
