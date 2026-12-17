"use client";

import {
  type AuthSessionClient,
  AuthSessionProvider,
  createSupabaseAuthSessionClient,
} from "@aqui-suena/ui/auth";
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
import { resolveSupabaseAuthConfig } from "@aqui-suena/web/app/supabase-auth-client";
import { createClient } from "@supabase/supabase-js";
import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";

type ProvidersProps = {
  children: ReactNode;
};

const queryClient = new QueryClient();

function createWebAuthSessionClient(): AuthSessionClient | null {
  if (typeof window === "undefined") {
    return null;
  }

  const config = resolveSupabaseAuthConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (config === null) {
    return null;
  }

  return createSupabaseAuthSessionClient(
    createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }),
  );
}

// Client boundary for shared providers. The Tamagui provider itself lives
// in shared code (@aqui-suena/ui) so web and native use the same setup.
// Locale and theme state start at their defaults and resolve
// persisted-then-detected in an effect: reading localStorage during render
// would break SSR hydration, so the first paint uses the defaults and the
// resolved values apply on mount. Manual choices persist in localStorage
// across reloads.
export function Providers({ children }: ProvidersProps) {
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);
  const [theme, setTheme] = useState<ThemePreference>("noche");
  const [authClient] = useState<AuthSessionClient | null>(() => createWebAuthSessionClient());

  useEffect(() => {
    setLocale(loadPersistedLocale(window.localStorage) ?? detectWebLocale());
    setTheme(loadPersistedTheme(window.localStorage) ?? "noche");
  }, []);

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
          <AuthSessionProvider client={authClient}>
            <AppChrome>{children}</AppChrome>
          </AuthSessionProvider>
        </PlaybackProvider>
      </LocaleProvider>
    </UiProvider>
  );
}
