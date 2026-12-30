import type { SupportedLocale } from "@aqui-suena/ui/i18n";
import { useEffect, useRef, useState } from "react";

export function useLocalizedField({
  value,
  locale,
  format,
  sanitize,
  parse,
  onCommit,
}: {
  readonly value: string;
  readonly locale: SupportedLocale;
  readonly format: (value: string, locale: SupportedLocale) => string;
  readonly sanitize: (value: string, locale: SupportedLocale) => string;
  readonly parse: (value: string, locale: SupportedLocale) => string | null;
  readonly onCommit: (value: string) => void;
}): {
  readonly displayValue: string;
  readonly onChangeText: (next: string) => void;
} {
  const [displayValue, setDisplayValue] = useState(() => format(value, locale));
  const pendingRef = useRef<string | null>(null);
  const localeRef = useRef(locale);
  const formatRef = useRef(format);
  formatRef.current = format;

  useEffect(() => {
    const localeChanged = localeRef.current !== locale;
    localeRef.current = locale;

    if (!localeChanged && pendingRef.current === value) {
      pendingRef.current = null;
      return;
    }

    pendingRef.current = null;
    setDisplayValue(formatRef.current(value, locale));
  }, [locale, value]);

  const onChangeText = (next: string): void => {
    const sanitized = sanitize(next, locale);
    setDisplayValue(sanitized);
    const parsed = parse(sanitized, locale) ?? "";
    pendingRef.current = parsed;

    if (parsed !== value) {
      onCommit(parsed);
    }
  };

  return { displayValue, onChangeText };
}
