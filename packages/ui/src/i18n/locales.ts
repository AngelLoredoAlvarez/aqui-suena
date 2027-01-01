import {
  type Dictionary,
  resolveLocale,
  type SupportedLocale,
} from "@aqui-suena/ui/i18n/dictionary";
import { en } from "@aqui-suena/ui/i18n/locales/en";
import { es } from "@aqui-suena/ui/i18n/locales/es";

export type { Dictionary, SupportedLocale } from "@aqui-suena/ui/i18n/dictionary";
export { defaultLocale, resolveLocale } from "@aqui-suena/ui/i18n/dictionary";
export { en } from "@aqui-suena/ui/i18n/locales/en";
export { es } from "@aqui-suena/ui/i18n/locales/es";

const dictionaries: Record<SupportedLocale, Dictionary> = { es, en };

export function getDictionary(locale: string | undefined): Dictionary {
  return dictionaries[resolveLocale(locale)];
}
