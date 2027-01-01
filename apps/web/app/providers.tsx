"use client";

import { AuthSessionProvider } from "@aqui-suena/ui/auth/auth-session";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import type { AuthSessionClient } from "@aqui-suena/ui/auth/types";
import { LocaleProvider } from "@aqui-suena/ui/i18n/locale-context";
import {
  detectWebLocale,
  loadPersistedLocale,
  savePersistedLocale,
} from "@aqui-suena/ui/i18n/locale-storage";
import { defaultLocale, type SupportedLocale } from "@aqui-suena/ui/i18n/locales";
import { PlaybackProvider } from "@aqui-suena/ui/playback";
import { UiProvider } from "@aqui-suena/ui/shared";
import { loadPersistedTheme, savePersistedTheme, type ThemePreference } from "@aqui-suena/ui/state";
import { AppChrome } from "@aqui-suena/web/app/app-chrome";
import { QueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

type ProvidersProps = {
  children: ReactNode;
};

const queryClient = new QueryClient();
const authPaths = new Set<string>(Object.values(authRoutes));

function needsAuthImmediately(pathname: string): boolean {
  return authPaths.has(pathname) || pathname === "/owner" || pathname.startsWith("/owner/");
}

async function createBrowserAuthSessionClient(): Promise<AuthSessionClient | null> {
  if (typeof window === "undefined") {
    return null;
  }

  const { createWebAuthSessionClient, resolveSupabaseAuthConfig } = await import(
    "@aqui-suena/web/app/supabase-auth-client"
  );

  const config = resolveSupabaseAuthConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  return createWebAuthSessionClient({
    config,
    origin: window.location.origin,
  });
}

// Client boundary for shared providers. The Tamagui provider itself lives
// in shared code (@aqui-suena/ui) so web and native use the same setup.
// Locale and theme state start at their defaults and resolve
// persisted-then-detected in an effect: reading localStorage during render
// would break SSR hydration, so the first paint uses the defaults and the
// resolved values apply on mount. Manual choices persist in localStorage
// across reloads.
export function Providers({ children }: ProvidersProps) {
  const pathname = usePathname();
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);
  const [theme, setTheme] = useState<ThemePreference>("noche");
  const [authClient, setAuthClient] = useState<AuthSessionClient | null>(null);
  const [authClientReady, setAuthClientReady] = useState(false);
  const authLoadRef = useRef<Promise<AuthSessionClient | null> | null>(null);

  const loadAuthClient = useCallback(() => {
    if (authLoadRef.current !== null) {
      return;
    }

    authLoadRef.current = createBrowserAuthSessionClient()
      .catch(() => null)
      .then((client) => {
        setAuthClient(client);
        setAuthClientReady(true);

        return client;
      });
  }, []);

  useEffect(() => {
    setLocale(loadPersistedLocale(window.localStorage) ?? detectWebLocale());
    setTheme(loadPersistedTheme(window.localStorage) ?? "noche");
  }, []);

  useEffect(() => {
    const host = window as unknown as { __AQUI_SUENA_HYDRATED__?: boolean };

    host.__AQUI_SUENA_HYDRATED__ = true;
    window.dispatchEvent(new Event("aqui-suena:hydrated"));
  }, []);

  useEffect(() => {
    if (needsAuthImmediately(pathname)) {
      loadAuthClient();
      return;
    }

    function cleanup(): void {
      window.removeEventListener("pointerdown", onInteraction, true);
      window.removeEventListener("keydown", onInteraction, true);
      window.removeEventListener("touchstart", onInteraction, true);
      window.removeEventListener("wheel", onInteraction, true);
    }
    function onInteraction(): void {
      cleanup();
      loadAuthClient();
    }

    window.addEventListener("pointerdown", onInteraction, true);
    window.addEventListener("keydown", onInteraction, true);
    window.addEventListener("touchstart", onInteraction, true);
    window.addEventListener("wheel", onInteraction, true);

    return cleanup;
  }, [loadAuthClient, pathname]);

  const handleChange = useCallback((next: SupportedLocale) => {
    setLocale(next);
    savePersistedLocale(window.localStorage, next);
  }, []);

  const handleThemeChange = useCallback((next: ThemePreference) => {
    setTheme(next);
    savePersistedTheme(window.localStorage, next);
  }, []);

  return (
    <UiProvider queryClient={queryClient} theme={theme} onThemeChange={handleThemeChange}>
      <LocaleProvider locale={locale} onChange={handleChange}>
        <PlaybackProvider>
          <AuthSessionProvider client={authClient} initializing={!authClientReady}>
            <AppChrome>{children}</AppChrome>
          </AuthSessionProvider>
        </PlaybackProvider>
      </LocaleProvider>
    </UiProvider>
  );
}
