export const SUPPORT_LOCALES = ["es", "en"] as const;

export type SupportLocale = (typeof SUPPORT_LOCALES)[number];

export function normalizeSupportLocale(value: unknown): SupportLocale {
  return typeof value === "string" && SUPPORT_LOCALES.includes(value as SupportLocale)
    ? (value as SupportLocale)
    : "en";
}
