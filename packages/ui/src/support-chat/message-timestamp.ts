import type { SupportedLocale } from "@aqui-suena/ui/i18n";

const MESSAGE_DATE_LOCALES: Record<SupportedLocale, string> = {
  es: "es-MX",
  en: "en-US",
};

export function formatSupportMessageTimestamp(
  createdAt: string,
  locale: SupportedLocale,
): string | null {
  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(MESSAGE_DATE_LOCALES[locale], {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
