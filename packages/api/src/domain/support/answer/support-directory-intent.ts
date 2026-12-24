import { foldForMatch } from "@aqui-suena/api/domain/support/answer/support-chat-text";
import { SUPPORT_LANGUAGE_RESOURCES } from "@aqui-suena/api/domain/support/answer/support-language-resources";

const DIRECTORY_OR_HOURS_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.directoryOrHours,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.directoryOrHours,
];

const DINING_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.dining,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.dining,
];

const APP_CONTEXT =
  /\b(app|aplicacion|soporte|support|cuenta|account|suscripcion|subscription|plan|planes|factura|invoice|pago|payment|billing)\b/u;

const BUSINESS_CONTEXT =
  /\b(negocio|negocios|comercio|comercios|tienda|local|restaurante|taqueria|pizzeria|ferreteria|dentista|medico|abogado|plomero|electricista|mecanico|veterinaria|panaderia|floreria|papeleria|lavanderia|taller|barberia|salon|business|businesses|restaurant|store|shop|dentist|doctor|lawyer|plumber|mechanic|bakery|laundry)\b/u;

const LISTING_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.listing,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.listing,
];

const DELIVERY_PATTERNS: readonly RegExp[] = [
  ...SUPPORT_LANGUAGE_RESOURCES.es.intent.delivery,
  ...SUPPORT_LANGUAGE_RESOURCES.en.intent.delivery,
];

const DAY_PATTERNS: readonly { readonly day: number; readonly pattern: RegExp }[] = [
  { day: 0, pattern: /\bdomingos?\b/u },
  { day: 1, pattern: /\blunes\b/u },
  { day: 2, pattern: /\bmartes\b/u },
  { day: 3, pattern: /\bmiercoles\b/u },
  { day: 4, pattern: /\bjueves\b/u },
  { day: 5, pattern: /\bviernes\b/u },
  { day: 6, pattern: /\bsabados?\b/u },
  { day: 0, pattern: /\bsundays?\b/u },
  { day: 1, pattern: /\bmondays?\b/u },
  { day: 2, pattern: /\btuesdays?\b/u },
  { day: 3, pattern: /\bwednesdays?\b/u },
  { day: 4, pattern: /\bthursdays?\b/u },
  { day: 5, pattern: /\bfridays?\b/u },
  { day: 6, pattern: /\bsaturdays?\b/u },
];

const RELATIVE_DAY_PATTERNS: readonly {
  readonly offsetDays: number;
  readonly pattern: RegExp;
}[] = [
  { offsetDays: 2, pattern: /\bpasado\s+manana\b/u },
  { offsetDays: 0, pattern: /\b(en|de|por)\s+la\s+manana\b|\besta\s+manana\b/u },
  { offsetDays: 1, pattern: /\bmanana\b|\btomorrow\b/u },
  { offsetDays: 0, pattern: /\bhoy\b|\btoday\b/u },
];

export const DEFAULT_SUPPORT_TIME_ZONE = "America/Mexico_City";

const MONTHS: Readonly<Record<string, number>> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  ene: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  sep: 9,
  set: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dic: 12,
  jan: 1,
  apr: 4,
  aug: 8,
  dec: 12,
};

const MONTH_PATTERN = Object.keys(MONTHS)
  .sort((left, right) => right.length - left.length)
  .join("|");

const DAY_MONTH_PATTERN = new RegExp(
  `\\b(\\d{1,2})\\s+(?:de\\s+)?(${MONTH_PATTERN})(?:\\s+(?:de\\s+)?(\\d{4}))?\\b`,
  "u",
);

const MONTH_DAY_PATTERN = new RegExp(
  `\\b(${MONTH_PATTERN})\\s+(\\d{1,2})(?:\\s*,?\\s*(\\d{4}))?\\b`,
  "u",
);

const NUMERIC_DATE_PATTERN =
  /\b(?:el|del|para\s+el)\s+(\d{1,2})\s*(?:[/-]\s*)?(\d{1,2})(?:\s*(?:[/-]\s*)?(\d{4}))?\b/u;

type ParsedCalendarDate = {
  readonly day: number;
  readonly month: number;
  readonly year: number | null;
};

type LocalDate = {
  readonly year: number;
  readonly month: number;
  readonly day: number;
};

function parseCalendarDate(text: string): ParsedCalendarDate | null {
  const dayMonth = DAY_MONTH_PATTERN.exec(text);

  if (dayMonth !== null) {
    const month = MONTHS[dayMonth[2] ?? ""];

    return month === undefined
      ? null
      : {
          day: Number(dayMonth[1]),
          month,
          year: dayMonth[3] === undefined ? null : Number(dayMonth[3]),
        };
  }

  const monthDay = MONTH_DAY_PATTERN.exec(text);

  if (monthDay !== null) {
    const month = MONTHS[monthDay[1] ?? ""];

    return month === undefined
      ? null
      : {
          day: Number(monthDay[2]),
          month,
          year: monthDay[3] === undefined ? null : Number(monthDay[3]),
        };
  }

  const numeric = NUMERIC_DATE_PATTERN.exec(text);

  if (numeric !== null) {
    return {
      day: Number(numeric[1]),
      month: Number(numeric[2]),
      year: numeric[3] === undefined ? null : Number(numeric[3]),
    };
  }

  return null;
}

function localDate(now: Date, timeZone: string): LocalDate {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);

    const value = (type: string): number =>
      Number(parts.find((part) => part.type === type)?.value ?? "0");

    return { year: value("year"), month: value("month"), day: value("day") };
  } catch {
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate() };
  }
}

function weekdayForDate(day: number, month: number, year: number): number | null {
  if (day < 1 || month < 1 || month > 12) return null;

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  if (day > daysInMonth) return null;

  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function requestedCalendarDay(text: string, now: Date, timeZone: string): number | null {
  const parsed = parseCalendarDate(text);

  if (parsed === null) return null;

  const today = localDate(now, timeZone);
  let year = parsed.year ?? today.year;

  if (
    parsed.year === null &&
    (parsed.month < today.month || (parsed.month === today.month && parsed.day < today.day))
  ) {
    year += 1;
  }

  return weekdayForDate(parsed.day, parsed.month, year);
}

function localWeekday(now: Date, timeZone: string, offsetDays: number): number {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const value = (type: string): number =>
      Number(parts.find((part) => part.type === type)?.value ?? "0");
    const date = new Date(Date.UTC(value("year"), value("month") - 1, value("day") + offsetDays));

    return date.getUTCDay();
  } catch {
    const date = new Date(now.getTime());

    date.setUTCDate(date.getUTCDate() + offsetDays);

    return date.getUTCDay();
  }
}

function fold(message: string): string {
  return message
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const AFTER_TIME_PATTERN =
  /\b(?:despues\s+de\s+las?|luego\s+de\s+las?|a\s+partir\s+de\s+las?|pasadas?\s+las?|after)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?:\s+(?:de\s+la\s+)?(manana|tarde|noche))?(?![a-z0-9])/u;

function parseAfterMinute(match: RegExpExecArray): number | null {
  const hourText = match[1];

  if (hourText === undefined) return null;

  const hour = Number(hourText);

  const minute = match[2] === undefined ? 0 : Number(match[2]);

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return null;
  }

  const wordPeriod = match[4];

  let period = match[3];

  if (period === undefined && wordPeriod !== undefined) {
    period = wordPeriod === "manana" ? "am" : "pm";
  }

  if (period !== undefined) {
    if (hour < 1 || hour > 12) return null;

    const normalizedHour = hour % 12;

    return (normalizedHour + (period === "pm" ? 12 : 0)) * 60 + minute;
  }

  if (hour > 23) return null;

  return hour * 60 + minute;
}

function findRequestedAfterMinute(message: string): {
  readonly normalized: string;
  readonly match: RegExpExecArray;
  readonly minute: number;
} | null {
  const normalized = fold(message);

  const match = AFTER_TIME_PATTERN.exec(normalized);

  if (match === null) return null;

  const minute = parseAfterMinute(match);

  if (minute === null) return null;

  return { normalized, match, minute };
}

export function requestedDirectoryAfterMinute(message: string): number | null {
  return findRequestedAfterMinute(message)?.minute ?? null;
}

export function stripRequestedDirectoryAfterMinute(message: string): string {
  const found = findRequestedAfterMinute(message);

  if (found === null) return message;

  return foldForMatch(
    `${found.normalized.slice(0, found.match.index)} ${found.normalized.slice(found.match.index + found.match[0].length)}`,
  );
}

export function requestedDirectoryDay(
  message: string,
  now: Date = new Date(),
  timeZone: string = DEFAULT_SUPPORT_TIME_ZONE,
): number | null {
  const text = stripRequestedDirectoryAfterMinute(fold(message));
  const calendarDay = requestedCalendarDay(text, now, timeZone);

  if (calendarDay !== null) return calendarDay;

  for (const { day, pattern } of DAY_PATTERNS) {
    if (pattern.test(text)) return day;
  }

  for (const { offsetDays, pattern } of RELATIVE_DAY_PATTERNS) {
    if (pattern.test(text)) return localWeekday(now, timeZone, offsetDays);
  }

  return null;
}

export function isDirectoryListingQuestion(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return LISTING_PATTERNS.some((pattern) => pattern.test(text));
}

export function isDiningQuestion(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return DINING_PATTERNS.some((pattern) => pattern.test(text));
}

export function requestsDelivery(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return DELIVERY_PATTERNS.some((pattern) => pattern.test(text));
}

export function isDirectoryOrHoursQuestion(message: string): boolean {
  const text = fold(message);

  if (APP_CONTEXT.test(text) && !BUSINESS_CONTEXT.test(text)) {
    return false;
  }

  return (
    LISTING_PATTERNS.some((pattern) => pattern.test(text)) ||
    DIRECTORY_OR_HOURS_PATTERNS.some((pattern) => pattern.test(text)) ||
    DINING_PATTERNS.some((pattern) => pattern.test(text)) ||
    DELIVERY_PATTERNS.some((pattern) => pattern.test(text))
  );
}
