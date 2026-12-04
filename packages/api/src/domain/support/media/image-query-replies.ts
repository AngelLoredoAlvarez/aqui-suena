import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

const MAX_SUMMARY_LENGTH = 120;

export const IMAGE_QUERY_REPLIES = {
  unavailable: {
    es: "No puedo analizar la foto ahora. Intenta de nuevo en un rato.",
    en: "I can't analyze the photo right now. Please try again shortly.",
  },
  quota: {
    es: "Alcanzaste el límite de consultas de fotos por hoy. Intenta de nuevo mañana.",
    en: "You reached today's photo query limit. Try again tomorrow.",
  },
  ambiguous: {
    es: "No pude identificar el negocio o producto en la foto. Dime el nombre del negocio o la ciudad y te ayudo a encontrarlo.",
    en: "I couldn't identify the business or product in the photo. Tell me the business name or city and I'll help you find it.",
  },
  blocked: {
    es: "No puedo analizar esa imagen. Si quieres, describe el negocio o producto y te ayudo a buscarlo.",
    en: "I can't analyze that image. If you want, describe the business or product and I'll help you find it.",
  },
} as const satisfies Record<string, Record<SupportLocale, string>>;

export function imageMatchReply(locale: SupportLocale, entry: SupportEvidenceEntry): string {
  const summary = entry.productName ?? entry.workTitle ?? entry.caption ?? entry.ocrText;
  const clean = summary === null ? null : summary.replace(/\s+/g, " ").trim();
  const bounded = clean === null || clean.length === 0 ? null : clean.slice(0, MAX_SUMMARY_LENGTH);
  const label = locale === "es" ? "Coincidencia visual" : "Visual match";

  return bounded === null
    ? `${label}: ${entry.businessName}`
    : `${label}: ${entry.businessName} — ${bounded}`;
}

export function imageCandidatesReply(locale: SupportLocale, names: readonly string[]): string {
  const prefix =
    locale === "es"
      ? "Puede ser alguno de estos negocios:"
      : "It could be one of these businesses:";

  return `${prefix}\n${names.map((name) => `- ${name}`).join("\n")}`;
}
