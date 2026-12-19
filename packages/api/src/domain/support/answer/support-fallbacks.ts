import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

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
  budget: {
    es: "El asistente alcanzó su límite de uso. Intenta más tarde o contacta soporte humano.",
    en: "The assistant reached its usage limit. Try again later or contact human support.",
  },
  noOpenBusinesses: {
    es: "No encontré negocios abiertos ahora.",
    en: "I couldn't find any businesses open right now.",
  },
  noBusinessesOnDay: {
    es: "No encontré negocios con horario ese día.",
    en: "I couldn't find any businesses with hours that day.",
  },
  noBusinesses: {
    es: "No encontré negocios en el directorio.",
    en: "I couldn't find any businesses in the directory.",
  },
  noProductOnDay: {
    es: "Ninguno de los negocios que venden ese producto tiene horario ese día.",
    en: "None of the businesses selling that product has hours that day.",
  },
  directoryClarification: {
    es: "¿Negocios de qué tipo? Dime qué buscas: comida, plomería, ferretería o algo a domicilio.",
    en: "What kind of business? Tell me what you're looking for: food, plumbing, hardware, or delivery.",
  },
  outOfScope: {
    es: "Solo puedo ayudarte con negocios, productos, servicios, horarios, direcciones, planes y soporte de la app. ¿Qué negocio o producto buscas?",
    en: "I can only help with businesses, products, services, hours, addresses, plans, and app support. What business or product are you looking for?",
  },
  blocked: {
    es: "No puedo ayudarte con ese mensaje. Si quieres, dime qué negocio, producto o plan necesitas y te ayudo a buscarlo.",
    en: "I can't help with that message. If you want, tell me which business, product, or plan you need and I'll help you find it.",
  },
  moderationUnavailable: {
    es: "No puedo revisar ese mensaje ahora. Intenta de nuevo en un rato.",
    en: "I can't review that message right now. Please try again shortly.",
  },
} as const satisfies Record<string, Record<SupportLocale, string>>;
