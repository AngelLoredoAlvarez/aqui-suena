"use client";

import { LocaleProvider } from "@aqui-suena/ui/i18n/locale-context";
import {
  detectWebLocale,
  loadPersistedLocale,
  savePersistedLocale,
} from "@aqui-suena/ui/i18n/locale-storage";
import { defaultLocale, type SupportedLocale } from "@aqui-suena/ui/i18n/locales";
import { PlaybackProvider } from "@aqui-suena/ui/playback";
import { UiProvider } from "@aqui-suena/ui/shared";
import { AppChrome } from "@aqui-suena/web/app/app-chrome";
import { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";

type ProvidersProps = {
  children: ReactNode;
};

const queryClient = new QueryClient();

// Client boundary for shared providers. The Tamagui provider itself lives
// in shared code (@aqui-suena/ui) so web and native use the same setup.
// Locale state starts at the default and resolves persisted-then-detected
// in an effect: reading localStorage during render would break SSR
// hydration, so the first paint uses `es` and the resolved locale applies
// on mount. The manual choice persists in localStorage across reloads.
export function Providers({ children }: ProvidersProps) {
  const [locale, setLocale] = useState<SupportedLocale>(defaultLocale);

  useEffect(() => {
    setLocale(loadPersistedLocale(window.localStorage) ?? detectWebLocale());
  }, []);

  const handleChange = useCallback((next: SupportedLocale) => {
    setLocale(next);
    savePersistedLocale(window.localStorage, next);
  }, []);

  return (
    <UiProvider queryClient={queryClient}>
      <LocaleProvider locale={locale} onChange={handleChange}>
        <PlaybackProvider>
          <AppChrome>{children}</AppChrome>
        </PlaybackProvider>
      </LocaleProvider>
    </UiProvider>
  );
}
