import type { Dictionary, SupportedLocale } from "@aqui-suena/ui/i18n/dictionary";
import { es } from "@aqui-suena/ui/i18n/locales/es";
import { createContext, type ReactNode, useContext, useMemo } from "react";

export type LocaleContextValue = {
  readonly locale: SupportedLocale;
  readonly dictionary: Dictionary;
  readonly onChange: (locale: SupportedLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export type LocaleProviderProps = {
  readonly locale: SupportedLocale;
  readonly dictionary?: Dictionary;
  readonly onChange: (locale: SupportedLocale) => void;
  readonly children: ReactNode;
};

// Shared locale state. The provider is controlled: each app boundary owns
// detection (navigator.language on web, expo-localization on native) and
// persistence, then passes the resolved locale plus onChange down. Card and
// Landing only read, never detect.
export function LocaleProvider({
  locale,
  dictionary = es,
  onChange,
  children,
}: LocaleProviderProps) {
  const value = useMemo<LocaleContextValue>(
    () => ({ locale, dictionary, onChange }),
    [locale, dictionary, onChange],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("useLocale must be used inside <LocaleProvider>");
  }
  return value;
}
