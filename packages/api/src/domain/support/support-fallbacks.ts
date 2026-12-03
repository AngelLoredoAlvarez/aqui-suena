import type { SupportLocale } from "@aqui-suena/api/domain/support/support-locale";

export const SUPPORT_FALLBACKS = {
  noAi: {
    es: "El asistente no está disponible en este entorno.",
    en: "The assistant is not available in this environment.",
  },
  error: {
    es: "No pude responder ahora. Intenta de nuevo o contacta soporte.",
    en: "I couldn't respond right now. Please try again or contact support.",
  },
  validation: {
    es: "No tengo evidencia suficiente para responder eso con seguridad. Te recomiendo contactar soporte humano.",
    en: "I don't have enough evidence to answer that safely. Please contact human support.",
  },
  disabled: {
    es: "El asistente está desactivado temporalmente.",
    en: "The assistant is temporarily disabled.",
  },
} as const satisfies Record<string, Record<SupportLocale, string>>;
