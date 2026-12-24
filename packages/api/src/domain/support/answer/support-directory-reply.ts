import { formatTime12h } from "@aqui-suena/api/domain/directory/contracts/listing";
import {
  type BusinessDetailsMode,
  businessDetails,
  formatSupportPrice,
  productQueryPluralDisplayLabel,
  SUPPORT_PRODUCT_LABELS,
} from "@aqui-suena/api/domain/support/answer/support-business-format";
import { supportDirectoryClassificationLabel } from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import type { SupportDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type { ProductQuery } from "@aqui-suena/api/domain/support/answer/support-product-query-model";

const DAY_NAMES_FULL: Record<SupportLocale, readonly string[]> = {
  es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export type SupportProductOffer = {
  readonly name: string;
  readonly price: number;
};

export type RenderDirectoryReplyInput = {
  readonly locale: SupportLocale;
  readonly evidence: SupportDirectoryEvidence;
  readonly productQuery?: ProductQuery | null;
  readonly productOffers?: ReadonlyMap<string, SupportProductOffer>;
  readonly businessPriority?: ReadonlyMap<string, number>;
  readonly pricePreference?: boolean;
};

function offerPrice(
  entry: SupportDirectoryEvidence["entries"][number],
  offers: ReadonlyMap<string, SupportProductOffer> | undefined,
): number {
  return offers?.get(entry.businessId)?.price ?? Number.POSITIVE_INFINITY;
}

function businessPriority(
  entry: SupportDirectoryEvidence["entries"][number],
  priorities: ReadonlyMap<string, number> | undefined,
): number {
  return priorities?.get(entry.businessId) ?? 0;
}

function businessGroup(
  entry: SupportDirectoryEvidence["entries"][number],
  priorities: ReadonlyMap<string, number> | undefined,
): number {
  return businessPriority(entry, priorities) > 0 ? 0 : 1;
}

function afterTimeSuffix(locale: SupportLocale, afterMinute: number | undefined): string {
  if (afterMinute === undefined) return "";

  return locale === "es"
    ? ` después de las ${formatTime12h(afterMinute)}`
    : ` after ${formatTime12h(afterMinute)}`;
}

function dayNames(locale: SupportLocale, day: number): string {
  return DAY_NAMES_FULL[locale][day] ?? String(day);
}

function locationSuffix(locale: SupportLocale, evidence: SupportDirectoryEvidence): string {
  const label = evidence.locationLabel ?? evidence.location;

  if (label === undefined || label.length === 0) return "";

  return locale === "es" ? ` en ${label}` : ` in ${label}`;
}

function intro(
  locale: SupportLocale,
  evidence: SupportDirectoryEvidence,
  productQuery: ProductQuery | null | undefined,
): string {
  const day = evidence.requestedDay;

  const delivery = evidence.delivery === true;

  const location = locationSuffix(locale, evidence);

  const after = afterTimeSuffix(locale, evidence.afterMinute);

  const classification =
    evidence.classification === undefined
      ? null
      : supportDirectoryClassificationLabel(evidence.classification, locale);

  if (evidence.productFilterMiss === true) {
    const label = productQueryPluralDisplayLabel(productQuery, locale);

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
      if (locale === "es") {
        alternatives = delivery
          ? `Estos negocios tienen horario el ${dayNames(locale, day)}${after} y servicio a domicilio${location}:`
          : `Estos negocios tienen horario el ${dayNames(locale, day)}${after}${location}:`;
      } else {
        alternatives = delivery
          ? `These businesses have hours on ${dayNames(locale, day)}${after} and offer delivery${location}:`
          : `These businesses have hours on ${dayNames(locale, day)}${after}${location}:`;
      }
    } else if (evidence.listing === true) {
      if (locale === "es") {
        alternatives = delivery
          ? `Este es el directorio de negocios con servicio a domicilio${location}:`
          : `Este es el directorio de negocios${location}:`;
      } else {
        alternatives = delivery
          ? `This is the business directory with delivery${location}:`
          : `This is the business directory${location}:`;
      }
    } else if (locale === "es") {
      alternatives = delivery
        ? `Estos negocios están abiertos ahora y tienen servicio a domicilio${location}:`
        : `Estos negocios están abiertos ahora${location}:`;
    } else {
      alternatives = delivery
        ? `These businesses are open now and offer delivery${location}:`
        : `These businesses are open now${location}:`;
    }

    return `${miss} ${alternatives}`;
  }

  const productLabel = productQueryPluralDisplayLabel(productQuery, locale);

  if (productLabel !== null) {
    if (day !== undefined) {
      if (locale === "es") {
        return delivery
          ? `Estos negocios venden ${productLabel}, tienen horario el ${dayNames(locale, day)}${after} y servicio a domicilio${location}:`
          : `Estos negocios venden ${productLabel} y tienen horario el ${dayNames(locale, day)}${after}${location}:`;
      }

      return delivery
        ? `These businesses sell ${productLabel}, have hours on ${dayNames(locale, day)}${after} and offer delivery${location}:`
        : `These businesses sell ${productLabel} and have hours on ${dayNames(locale, day)}${after}${location}:`;
    }

    if (evidence.listing === true) {
      if (locale === "es") {
        return delivery
          ? `Estos negocios venden ${productLabel}${after} y tienen servicio a domicilio${location}:`
          : `Estos negocios venden ${productLabel}${after}${location}:`;
      }

      return delivery
        ? `These businesses sell ${productLabel}${after} and offer delivery${location}:`
        : `These businesses sell ${productLabel}${after}${location}:`;
    }

    if (locale === "es") {
      return delivery
        ? `Estos negocios venden ${productLabel}, están abiertos ahora${after} y tienen servicio a domicilio${location}:`
        : `Estos negocios venden ${productLabel}, están abiertos ahora${after}${location}:`;
    }

    return delivery
      ? `These businesses sell ${productLabel}, are open now${after} and offer delivery${location}:`
      : `These businesses sell ${productLabel}, are open now${after}${location}:`;
  }

  if (day !== undefined) {
    if (locale === "es") {
      return delivery
        ? `Estos negocios tienen horario el ${dayNames(locale, day)}${after} y servicio a domicilio${location}:`
        : `Horarios del ${dayNames(locale, day)}${after}${location}:`;
    }

    return delivery
      ? `These businesses have hours on ${dayNames(locale, day)}${after} and offer delivery${location}:`
      : `Hours for ${dayNames(locale, day)}${after}${location}:`;
  }

  if (evidence.listing === true) {
    if (classification !== null) {
      if (locale === "es") {
        return delivery
          ? `Directorio de ${classification}${after} con servicio a domicilio${location}:`
          : `Directorio de ${classification}${after}${location}:`;
      }

      return delivery
        ? `Directory of ${classification}${after} with delivery${location}:`
        : `Directory of ${classification}${after}${location}:`;
    }

    if (locale === "es") {
      return delivery
        ? `Directorio de negocios con servicio a domicilio${location}:`
        : `Directorio de negocios${location}:`;
    }

    return delivery
      ? `Business directory with delivery${location}:`
      : `Business directory${location}:`;
  }

  if (classification !== null) {
    if (locale === "es") {
      return delivery
        ? `Estos ${classification} están abiertos ahora${after} y tienen servicio a domicilio${location}:`
        : `Estos ${classification} están abiertos ahora${after}${location}:`;
    }

    return delivery
      ? `These ${classification} are open now${after} and offer delivery${location}:`
      : `These ${classification} are open now${after}${location}:`;
  }

  if (locale === "es") {
    return delivery
      ? `Estos negocios están abiertos ahora y tienen servicio a domicilio${location}:`
      : `Estos negocios están abiertos ahora${location}:`;
  }

  return delivery
    ? `These businesses are open now and offer delivery${location}:`
    : `These businesses are open now${location}:`;
}

export function noOpenProductReply(
  locale: SupportLocale,
  productQuery: ProductQuery | null | undefined,
  afterMinute?: number,
): string {
  const label = productQueryPluralDisplayLabel(productQuery, locale);
  const after = afterTimeSuffix(locale, afterMinute);

  if (label === null) {
    return locale === "es"
      ? `No encontré negocios abiertos ahora que vendan ese producto${after}.`
      : `I couldn't find any businesses open right now selling that product${after}.`;
  }

  return locale === "es"
    ? `No encontré negocios abiertos ahora que vendan ${label}${after}.`
    : `I couldn't find any businesses open right now selling ${label}${after}.`;
}

export function noProductReply(
  locale: SupportLocale,
  productQuery: ProductQuery | null | undefined,
  day: number | undefined,
  afterMinute?: number,
): string {
  const label = productQueryPluralDisplayLabel(productQuery, locale);

  const after = afterTimeSuffix(locale, afterMinute);

  if (label === null) {
    if (day === undefined) {
      return locale === "es"
        ? `No encontré negocios que vendan ese producto${after}.`
        : `I couldn't find businesses selling that product${after}.`;
    }

    return locale === "es"
      ? `No encontré negocios que vendan ese producto con horario el ${dayNames(locale, day)}${after}.`
      : `I couldn't find businesses selling that product with hours on ${dayNames(locale, day)}${after}.`;
  }

  if (day === undefined) {
    return locale === "es"
      ? `No encontré negocios que vendan ${label}${after}.`
      : `I couldn't find businesses selling ${label}${after}.`;
  }

  return locale === "es"
    ? `No encontré negocios que vendan ${label} con horario el ${dayNames(locale, day)}${after}.`
    : `I couldn't find businesses selling ${label} with hours on ${dayNames(locale, day)}${after}.`;
}

export function noBusinessesAfterTimeReply(
  locale: SupportLocale,
  day: number,
  afterMinute: number,
): string {
  const after = afterTimeSuffix(locale, afterMinute);

  const dayName = dayNames(locale, day);

  return locale === "es"
    ? `No encontré negocios con horario el ${dayName}${after}.`
    : `I couldn't find any businesses with hours on ${dayName}${after}.`;
}

function entryLine(
  entry: SupportDirectoryEvidence["entries"][number],
  locale: SupportLocale,
  mode: BusinessDetailsMode,
  requestedDay: number | undefined,
  offer: SupportProductOffer | undefined,
  pricePreference: boolean,
): string {
  const labels = SUPPORT_PRODUCT_LABELS[locale];

  const details = [
    ...(pricePreference && offer !== undefined
      ? [`${labels.product}: ${offer.name}`, `${labels.price}: ${formatSupportPrice(offer.price)}`]
      : []),
    ...businessDetails(entry, locale, mode, requestedDay),
  ];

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

  const pricePreference = input.pricePreference === true;

  const productOffers = input.productOffers;

  const showPrices =
    pricePreference &&
    evidence.entries.some((entry) => productOffers?.has(entry.businessId) === true);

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

  const entries = showPrices
    ? [...evidence.entries].sort((left, right) => {
        const byGroup =
          businessGroup(left, input.businessPriority) -
          businessGroup(right, input.businessPriority);

        if (byGroup !== 0) {
          return byGroup;
        }

        const byPrice = offerPrice(left, productOffers) - offerPrice(right, productOffers);

        if (byPrice !== 0) {
          return byPrice;
        }

        return (
          businessPriority(right, input.businessPriority) -
          businessPriority(left, input.businessPriority)
        );
      })
    : evidence.entries;

  const lines = [
    intro(locale, evidence, input.productQuery),
    "",
    ...entries.map((entry) =>
      entryLine(
        entry,
        locale,
        mode,
        evidence.requestedDay,
        productOffers?.get(entry.businessId),
        showPrices,
      ),
    ),
  ];

  const overflow = overflowNote(evidence, locale);

  if (overflow !== null) {
    lines.push("", overflow);
  }

  return lines.join("\n");
}
