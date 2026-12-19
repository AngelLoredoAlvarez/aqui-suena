import { formatTime12h } from "@aqui-suena/api/domain/directory/contracts/listing";
import type { SupportDirectoryEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import { productQuerySegments } from "@aqui-suena/api/domain/support/answer/support-product-query-matching";
import type {
  ProductQuery,
  ProductQueryCategory,
  ProductQuerySegment,
} from "@aqui-suena/api/domain/support/answer/support-product-query-model";
import { formatSupportClock } from "@aqui-suena/api/domain/support/answer/support-time-format";

const DAY_NAMES: Record<SupportLocale, readonly string[]> = {
  es: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const PRODUCT_CATEGORY_LABELS: Record<SupportLocale, Readonly<Record<string, string>>> = {
  es: { dessert: "postres" },
  en: { dessert: "desserts" },
};

const FIELD_LABELS: Record<
  SupportLocale,
  { readonly address: string; readonly phone: string; readonly hours: string }
> = {
  es: { address: "Dirección", phone: "Teléfono", hours: "Horarios" },
  en: { address: "Address", phone: "Phone", hours: "Hours" },
};

export const SUPPORT_PRODUCT_LABELS: Record<
  SupportLocale,
  { readonly product: string; readonly price: string }
> = {
  es: { product: "Producto", price: "Precio" },
  en: { product: "Product", price: "Price" },
};

export type BusinessDetailsEntry = {
  readonly businessAddress: string | null;
  readonly businessPhone: string | null;
  readonly hours: SupportDirectoryEntry["hours"];
  readonly closesAt?: string | null;
};

export type BusinessDetailsMode = "open" | "day" | "listing";

function joinRanges(ranges: readonly string[], locale: SupportLocale): string {
  if (ranges.length <= 1) {
    return ranges[0] ?? "";
  }

  const first = ranges[0] ?? "";
  const last = ranges[ranges.length - 1] ?? "";

  if (ranges.length === 2) {
    return `${first}${locale === "es" ? " y " : " and "}${last}`;
  }

  const head = ranges.slice(0, -1).join(", ");

  return locale === "es" ? `${head} y ${last}` : `${head}, and ${last}`;
}

function rangesOf(hours: SupportDirectoryEntry["hours"], locale: SupportLocale): string {
  const ranges = hours
    .slice()
    .sort((left, right) => left.openMinute - right.openMinute)
    .map((hour) => `${formatTime12h(hour.openMinute)}–${formatTime12h(hour.closeMinute)}`);

  return joinRanges(ranges, locale);
}

export function weeklyHours(hours: SupportDirectoryEntry["hours"], locale: SupportLocale): string {
  if (hours.length === 0) {
    return locale === "es" ? "no disponible" : "not available";
  }

  const byDay = new Map<number, SupportDirectoryEntry["hours"][number][]>();

  for (const hour of hours) {
    const day = byDay.get(hour.day);

    if (day === undefined) {
      byDay.set(hour.day, [hour]);
    } else {
      day.push(hour);
    }
  }

  const groups: { start: number; end: number; ranges: string | null }[] = [];

  for (let day = 0; day < 7; day += 1) {
    const dayHours = byDay.get(day);
    const ranges = dayHours === undefined ? null : rangesOf(dayHours, locale);
    const last = groups.at(-1);

    if (last !== undefined && last.end === day - 1 && last.ranges === ranges) {
      last.end = day;
    } else {
      groups.push({ start: day, end: day, ranges });
    }
  }

  const open: string[] = [];
  const closed: string[] = [];

  for (const group of groups) {
    const start = DAY_NAMES[locale][group.start] ?? String(group.start);
    const end = DAY_NAMES[locale][group.end] ?? String(group.end);
    const days = group.start === group.end ? start : `${start}–${end}`;

    if (group.ranges === null) {
      closed.push(days);
    } else {
      open.push(`${days} ${group.ranges}`);
    }
  }

  const closedLabel = locale === "es" ? "cerrado" : "closed";

  if (closed.length > 0) {
    open.push(`${closedLabel} ${closed.join(", ")}`);
  }

  return open.join("; ");
}

function dayRanges(
  entry: BusinessDetailsEntry,
  locale: SupportLocale,
  requestedDay: number | undefined,
): string {
  const hours =
    requestedDay === undefined
      ? entry.hours
      : entry.hours.filter((hour) => hour.day === requestedDay);

  if (hours.length === 0) {
    return locale === "es" ? "no disponible" : "not available";
  }

  return rangesOf(hours, locale);
}

function categoryLabel(
  categories: readonly ProductQueryCategory[],
  locale: SupportLocale,
): string | null {
  if (categories.length === 0) {
    return null;
  }

  return categories
    .map(
      (category) =>
        category.labels?.[locale] ??
        PRODUCT_CATEGORY_LABELS[locale][category.name] ??
        category.name,
    )
    .join(", ");
}

const PHRASE_COMPLEMENT_MARKERS = new Set([
  "a",
  "al",
  "con",
  "de",
  "del",
  "en",
  "for",
  "from",
  "in",
  "of",
  "para",
  "por",
  "sin",
  "to",
  "with",
  "without",
]);

export function productQueryLabel(
  query: ProductQuery | null | undefined,
  locale: SupportLocale,
): string | null {
  if (query === null || query === undefined) {
    return null;
  }

  if (query.terms.length > 0) {
    if (query.displayPhrase !== undefined && query.displayPhrase.length > 0) {
      return query.displayPhrase;
    }

    if (query.displayTerms !== undefined && query.displayTerms.length > 0) {
      return query.displayTerms.join(" ");
    }

    return query.terms.join(" ");
  }

  return categoryLabel(query.categories, locale);
}

function pluralizeSpanish(term: string): string {
  if (term.endsWith("s") || /\d/u.test(term) || !/[aeiou]/u.test(term)) return term;

  if (term.endsWith("z")) return `${term.slice(0, -1)}ces`;

  if (/[aeiou]$/u.test(term)) return `${term}s`;

  return `${term}es`;
}

function pluralizeSpanishPhrase(phrase: string): string {
  const terms = phrase.split(" ").filter((term) => term.length > 0);

  if (terms.length === 0) {
    return "";
  }

  const markerIndex = terms.findIndex((term) => PHRASE_COMPLEMENT_MARKERS.has(term));
  const headLength = markerIndex === -1 ? terms.length : markerIndex;
  const headTerms = terms.slice(0, headLength);

  if (headTerms.length === 0) {
    return terms.join(" ");
  }

  if (headTerms.some((term) => term.endsWith("s"))) {
    return terms.join(" ");
  }

  return [...headTerms.map(pluralizeSpanish), ...terms.slice(headLength)].join(" ");
}

function segmentDisplayLabel(segment: ProductQuerySegment, locale: SupportLocale): string | null {
  if (segment.terms.length > 0) {
    if (segment.displayPhrase !== undefined && segment.displayPhrase.length > 0) {
      return segment.displayPhrase;
    }

    if (segment.displayTerms !== undefined && segment.displayTerms.length > 0) {
      return segment.displayTerms.join(" ");
    }

    const [first = "", ...rest] = segment.terms;

    const label = locale === "es" ? pluralizeSpanish(first) : first;

    return [label, ...rest].filter((term) => term.length > 0).join(" ");
  }

  return categoryLabel(segment.categories, locale);
}

function segmentPluralDisplayLabel(
  segment: ProductQuerySegment,
  locale: SupportLocale,
): string | null {
  if (segment.terms.length > 0) {
    const phrase =
      segment.displayPhrase !== undefined && segment.displayPhrase.length > 0
        ? segment.displayPhrase
        : (segment.displayTerms !== undefined && segment.displayTerms.length > 0
            ? segment.displayTerms
            : segment.terms
          ).join(" ");

    return locale === "es" ? pluralizeSpanishPhrase(phrase) : phrase;
  }

  return categoryLabel(segment.categories, locale);
}

function joinDisplayLabels(labels: readonly string[], locale: SupportLocale): string {
  if (labels.length <= 1) {
    return labels[0] ?? "";
  }

  const conjunction = locale === "es" ? "y" : "and";

  if (labels.length === 2) {
    return `${labels[0]} ${conjunction} ${labels[1]}`;
  }

  return `${labels.slice(0, -1).join(", ")} ${conjunction} ${labels[labels.length - 1]}`;
}

export function productQueryDisplayLabel(
  query: ProductQuery | null | undefined,
  locale: SupportLocale,
): string | null {
  if (query === null || query === undefined) {
    return null;
  }

  const segments = productQuerySegments(query);

  if (segments.length > 1) {
    const labels = segments
      .map((segment) => segmentDisplayLabel(segment, locale))
      .filter((label): label is string => label !== null && label.length > 0);

    if (labels.length > 0) {
      return joinDisplayLabels(labels, locale);
    }
  }

  if (query.terms.length > 0) {
    if (query.displayPhrase !== undefined && query.displayPhrase.length > 0) {
      return query.displayPhrase;
    }

    if (query.displayTerms !== undefined && query.displayTerms.length > 0) {
      return query.displayTerms.join(" ");
    }

    const [first = "", ...rest] = query.terms;
    const label = locale === "es" ? pluralizeSpanish(first) : first;

    return [label, ...rest].filter((term) => term.length > 0).join(" ");
  }

  if (query.categories.length === 0) {
    return null;
  }

  return productQueryLabel(query, locale);
}

export function productQueryPluralDisplayLabel(
  query: ProductQuery | null | undefined,
  locale: SupportLocale,
): string | null {
  if (query === null || query === undefined) {
    return null;
  }

  const segments = productQuerySegments(query);

  if (segments.length > 1) {
    const labels = segments
      .map((segment) => segmentPluralDisplayLabel(segment, locale))
      .filter((label): label is string => label !== null && label.length > 0);

    if (labels.length > 0) {
      return joinDisplayLabels(labels, locale);
    }
  }

  if (query.terms.length > 0) {
    return segmentPluralDisplayLabel(query, locale);
  }

  if (query.categories.length === 0) {
    return null;
  }

  return productQueryLabel(query, locale);
}

export function formatSupportPrice(priceCents: number): string {
  const amount = Number.isFinite(priceCents) ? priceCents / 100 : 0;

  return `$${amount.toFixed(2)} MXN`;
}

export function businessDetails(
  entry: BusinessDetailsEntry,
  locale: SupportLocale,
  mode: BusinessDetailsMode,
  requestedDay?: number,
): string[] {
  const labels = FIELD_LABELS[locale];
  const details: string[] = [];

  if (entry.businessAddress !== null && entry.businessAddress.trim().length > 0) {
    details.push(`${labels.address}: ${entry.businessAddress.trim()}`);
  }

  if (entry.businessPhone !== null && entry.businessPhone.trim().length > 0) {
    details.push(`${labels.phone}: ${entry.businessPhone.trim()}`);
  }

  let hours: string;

  if (mode === "open") {
    if (entry.closesAt === undefined || entry.closesAt === null) {
      hours = locale === "es" ? "no disponible" : "not available";
    } else {
      hours =
        locale === "es"
          ? `Abre hasta las ${formatSupportClock(entry.closesAt)}`
          : `Open until ${formatSupportClock(entry.closesAt)}`;
    }
  } else if (mode === "day") {
    hours = dayRanges(entry, locale, requestedDay);
  } else {
    hours = weeklyHours(entry.hours, locale);
  }

  details.push(`${labels.hours}: ${hours}`);

  return details;
}

export function businessLocationDetails(
  entry: BusinessDetailsEntry,
  locale: SupportLocale,
): string[] {
  const labels = FIELD_LABELS[locale];
  const details: string[] = [];

  if (entry.businessAddress !== null && entry.businessAddress.trim().length > 0) {
    details.push(`${labels.address}: ${entry.businessAddress.trim()}`);
  }

  if (entry.hours.length > 0) {
    details.push(`${labels.hours}: ${weeklyHours(entry.hours, locale)}`);
  }

  return details;
}
