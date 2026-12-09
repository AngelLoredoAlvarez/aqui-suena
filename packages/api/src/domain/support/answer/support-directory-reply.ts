import {
  type BusinessDetailsMode,
  businessDetails,
  productQueryDisplayLabel,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import type { SupportDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";

const DAY_NAMES_FULL: Record<SupportLocale, readonly string[]> = {
  es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export type RenderDirectoryReplyInput = {
  readonly locale: SupportLocale;
  readonly evidence: SupportDirectoryEvidence;
  readonly productQuery?: ProductQuery | null;
};

function intro(
  locale: SupportLocale,
  evidence: SupportDirectoryEvidence,
  productQuery: ProductQuery | null | undefined,
): string {
  const day = evidence.requestedDay;

  if (evidence.productFilterMiss === true) {
    const label = productQueryDisplayLabel(productQuery, locale);

    let miss: string;

    if (label === null) {
      miss =
        locale === "es"
          ? "No encontré negocios que vendan ese producto."
          : "I couldn't find businesses selling that product.";
    } else {
      miss =
        locale === "es"
          ? `No encontré negocios que vendan "${label}".`
          : `I couldn't find businesses selling "${label}".`;
    }

    let alternatives: string;

    if (day !== undefined) {
      alternatives =
        locale === "es"
          ? `Estos negocios tienen horario el ${DAY_NAMES_FULL[locale][day]}:`
          : `These businesses have hours on ${DAY_NAMES_FULL[locale][day]}:`;
    } else if (evidence.listing === true) {
      alternatives =
        locale === "es" ? "Este es el directorio de negocios:" : "This is the business directory:";
    } else {
      alternatives =
        locale === "es" ? "Estos negocios están abiertos ahora:" : "These businesses are open now:";
    }

    return `${miss} ${alternatives}`;
  }

  const productLabel = productQueryDisplayLabel(productQuery, locale);

  if (productLabel !== null) {
    if (day !== undefined) {
      return locale === "es"
        ? `Estos negocios venden ${productLabel} y tienen horario el ${DAY_NAMES_FULL[locale][day]}:`
        : `These businesses sell ${productLabel} and have hours on ${DAY_NAMES_FULL[locale][day]}:`;
    }

    return locale === "es"
      ? `Estos negocios venden ${productLabel}:`
      : `These businesses sell ${productLabel}:`;
  }

  if (day !== undefined) {
    return locale === "es"
      ? `Horarios del ${DAY_NAMES_FULL[locale][day]}:`
      : `Hours for ${DAY_NAMES_FULL[locale][day]}:`;
  }

  if (evidence.listing === true) {
    return locale === "es" ? "Directorio de negocios:" : "Business directory:";
  }

  return locale === "es"
    ? "Estos negocios están abiertos ahora:"
    : "These businesses are open now:";
}

export function noProductReply(
  locale: SupportLocale,
  productQuery: ProductQuery | null | undefined,
  day: number | undefined,
): string {
  const label = productQueryDisplayLabel(productQuery, locale);

  if (label === null) {
    if (day === undefined) {
      return locale === "es"
        ? "No encontré negocios que vendan ese producto."
        : "I couldn't find businesses selling that product.";
    }

    return locale === "es"
      ? `No encontré negocios que vendan ese producto con horario el ${DAY_NAMES_FULL[locale][day]}.`
      : `I couldn't find businesses selling that product with hours on ${DAY_NAMES_FULL[locale][day]}.`;
  }

  if (day === undefined) {
    return locale === "es"
      ? `No encontré negocios que vendan ${label}.`
      : `I couldn't find businesses selling ${label}.`;
  }

  return locale === "es"
    ? `No encontré negocios que vendan ${label} con horario el ${DAY_NAMES_FULL[locale][day]}.`
    : `I couldn't find businesses selling ${label} with hours on ${DAY_NAMES_FULL[locale][day]}.`;
}

function entryLine(
  entry: SupportDirectoryEvidence["entries"][number],
  locale: SupportLocale,
  mode: BusinessDetailsMode,
  requestedDay?: number,
): string {
  const details = businessDetails(entry, locale, mode, requestedDay);

  return `‣ ${entry.businessName} | ${details.join(" | ")}`;
}

function overflowNote(evidence: SupportDirectoryEvidence, locale: SupportLocale): string | null {
  const omitted = Math.max(0, evidence.totalOpen - evidence.entries.length);

  if (omitted === 0) {
    return null;
  }

  if (evidence.listing === true) {
    if (locale === "es") {
      return omitted === 1
        ? "Hay 1 negocio más en el directorio."
        : `Hay ${omitted} negocios más en el directorio.`;
    }

    return omitted === 1
      ? "There is 1 more business in the directory."
      : `There are ${omitted} more businesses in the directory.`;
  }

  if (evidence.requestedDay !== undefined) {
    if (locale === "es") {
      return omitted === 1
        ? "Hay 1 negocio más con horario ese día."
        : `Hay ${omitted} negocios más con horario ese día.`;
    }

    return omitted === 1
      ? "There is 1 more business with hours that day."
      : `There are ${omitted} more businesses with hours that day.`;
  }

  if (locale === "es") {
    return omitted === 1 ? "Hay 1 negocio abierto más." : `Hay ${omitted} negocios abiertos más.`;
  }

  return omitted === 1
    ? "There is 1 more open business."
    : `There are ${omitted} more open businesses.`;
}

export function renderDirectoryReply(input: RenderDirectoryReplyInput): string {
  const { evidence, locale } = input;

  if (evidence.entries.length === 0) {
    return "";
  }

  let mode: BusinessDetailsMode;

  if (evidence.requestedDay !== undefined) {
    mode = "day";
  } else if (evidence.listing === true) {
    mode = "listing";
  } else {
    mode = "open";
  }

  const lines = [
    intro(locale, evidence, input.productQuery),
    "",
    ...evidence.entries.map((entry) => entryLine(entry, locale, mode, evidence.requestedDay)),
  ];

  const overflow = overflowNote(evidence, locale);

  if (overflow !== null) {
    lines.push("", overflow);
  }

  return lines.join("\n");
}
