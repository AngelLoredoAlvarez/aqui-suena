import { formatTime12h } from "@aqui-suena/api/time-format";
import type { SupportedLocale } from "@aqui-suena/ui/i18n";

const BUSINESS_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const BUSINESS_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseBusinessTimeMinutes(value: string): number | null {
  const match = BUSINESS_TIME_PATTERN.exec(value);

  if (match === null) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

export function isValidBusinessTimeRange(open: string, close: string): boolean {
  const openMinute = parseBusinessTimeMinutes(open);
  const closeMinute = parseBusinessTimeMinutes(close);

  return openMinute !== null && closeMinute !== null && openMinute !== closeMinute;
}

function businessTimeRangeDurationMinutes(open: string, close: string): number | null {
  const openMinute = parseBusinessTimeMinutes(open);
  const closeMinute = parseBusinessTimeMinutes(close);

  if (openMinute === null || closeMinute === null) {
    return null;
  }

  const duration = (closeMinute - openMinute + 1440) % 1440;

  return duration === 0 ? null : duration;
}

function addBusinessTimeMinutes(value: string, minutes: number): string | null {
  const start = parseBusinessTimeMinutes(value);

  if (start === null) {
    return null;
  }

  const total = (start + minutes) % 1440;

  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

export function nextBusinessTimeRange(range: { readonly open: string; readonly close: string }): {
  readonly open: string;
  readonly close: string;
} {
  const duration = businessTimeRangeDurationMinutes(range.open, range.close);
  const close = duration === null ? "" : (addBusinessTimeMinutes(range.close, duration) ?? "");

  return { open: range.close, close };
}

export function sanitizeBusinessTimeInput(value: string): string {
  return value.replace(/[^\d:]/g, "").slice(0, 5);
}

export function sanitizeBusinessDateInput(value: string): string {
  return value.replace(/[^\d-]/g, "").slice(0, 10);
}

export function isValidBusinessDate(value: string): boolean {
  const match = BUSINESS_DATE_PATTERN.exec(value);

  if (match === null) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function formatBusinessTimeValue(value: string): string {
  const minutes = parseBusinessTimeMinutes(value);

  if (minutes === null) {
    return value;
  }

  return formatTime12h(minutes);
}

export function sanitizeBusinessTimeFieldInput(value: string): string {
  return value.replace(/[^0-9aApPmM:.\s]/g, "").slice(0, 10);
}

export type BusinessTimePeriod = "AM" | "PM";

export type BusinessTimeResolution = {
  readonly canonical: string;
  readonly display: string;
};

export function businessTimePeriod(value: string): BusinessTimePeriod | null {
  const minutes = parseBusinessTimeMinutes(value);

  if (minutes === null) {
    return null;
  }

  return Math.floor(minutes / 60) >= 12 ? "PM" : "AM";
}

function canonicalFrom12Hour(
  hour: number,
  minute: number,
  period: BusinessTimePeriod,
): string | null {
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
    return null;
  }

  let hour24: number;

  if (period === "PM") {
    hour24 = hour === 12 ? 12 : hour + 12;
  } else {
    hour24 = hour === 12 ? 0 : hour;
  }

  return `${pad2(hour24)}:${pad2(minute)}`;
}

function resolutionFromCanonical(canonical: string | null): BusinessTimeResolution | null {
  if (canonical === null) {
    return null;
  }

  return { canonical, display: formatBusinessTimeValue(canonical) };
}

function parseExplicitPeriodTime(value: string): BusinessTimeResolution | null {
  const colon = /^(\d{1,2}):(\d{1,2})\s*([AaPp])(?:\.?\s*[Mm]\.?)?$/.exec(value);

  if (colon !== null) {
    const period: BusinessTimePeriod = colon[3]?.toLowerCase() === "p" ? "PM" : "AM";

    return resolutionFromCanonical(canonicalFrom12Hour(Number(colon[1]), Number(colon[2]), period));
  }

  const compact = /^(\d{1,4})\s*([AaPp])(?:\.?\s*[Mm]\.?)?$/.exec(value);

  if (compact === null) {
    return null;
  }

  const digits = compact[1] ?? "";
  const period: BusinessTimePeriod = compact[2]?.toLowerCase() === "p" ? "PM" : "AM";

  let hour: number;
  let minute: number;

  if (digits.length <= 2) {
    hour = Number(digits);
    minute = 0;
  } else if (digits.length === 3) {
    hour = Number(digits.slice(0, 1));
    minute = Number(digits.slice(1));
  } else {
    hour = Number(digits.slice(0, 2));
    minute = Number(digits.slice(2));
  }

  return resolutionFromCanonical(canonicalFrom12Hour(hour, minute, period));
}

export function parseBusinessTimeInput(value: string): string | null {
  return parseExplicitPeriodTime(value.trim())?.canonical ?? null;
}

export function parseBusinessTimeFieldInput(
  value: string,
  fallbackPeriod: BusinessTimePeriod,
): string | null {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const explicit = parseExplicitPeriodTime(trimmed);

  if (explicit !== null) {
    return explicit.canonical;
  }

  const colon = /^(\d{1,2}):(\d{1,2})$/.exec(trimmed);

  if (colon !== null) {
    const minuteText = colon[2] ?? "";
    const minute = minuteText.length === 1 ? Number(minuteText) * 10 : Number(minuteText);

    return canonicalFrom12Hour(Number(colon[1]), minute, fallbackPeriod);
  }

  if (!/^\d{1,4}$/.test(trimmed)) {
    return null;
  }

  if (trimmed.length <= 2) {
    return canonicalFrom12Hour(Number(trimmed), 0, fallbackPeriod);
  }

  if (trimmed.length === 3) {
    return canonicalFrom12Hour(
      Number(trimmed.slice(0, 1)),
      Number(trimmed.slice(1)),
      fallbackPeriod,
    );
  }

  const hour24 = Number(trimmed.slice(0, 2));
  const minute = Number(trimmed.slice(2));

  if (hour24 > 23 || minute > 59) {
    return null;
  }

  return `${pad2(hour24)}:${pad2(minute)}`;
}

export function autoFormatBusinessTimeInput(
  value: string,
  fallbackPeriod: BusinessTimePeriod,
): BusinessTimeResolution | null {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const explicit = parseExplicitPeriodTime(trimmed);

  if (explicit !== null) {
    return explicit;
  }

  const colon = /^(\d{1,2}):(\d{2})$/.exec(trimmed);

  if (colon !== null) {
    return resolutionFromCanonical(
      canonicalFrom12Hour(Number(colon[1]), Number(colon[2]), fallbackPeriod),
    );
  }

  if (/^\d{4}$/.test(trimmed)) {
    return resolutionFromCanonical(parseBusinessTimeFieldInput(trimmed, fallbackPeriod));
  }

  return null;
}

export function completeBusinessTimeInput(
  value: string,
  fallbackPeriod: BusinessTimePeriod,
): BusinessTimeResolution | null {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  return resolutionFromCanonical(parseBusinessTimeFieldInput(trimmed, fallbackPeriod));
}

export function formatBusinessDateValue(value: string, locale: SupportedLocale): string {
  const match = BUSINESS_DATE_PATTERN.exec(value);

  if (match === null || !isValidBusinessDate(value)) {
    return value;
  }

  const year = match[1];
  const month = match[2];
  const day = match[3];

  return locale === "en" ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
}

export function maskBusinessDateInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function parseBusinessDateInput(value: string, locale: SupportedLocale): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (match === null) {
    return null;
  }

  const first = match[1];
  const second = match[2];
  const year = match[3];

  if (first === undefined || second === undefined || year === undefined) {
    return null;
  }

  const month = locale === "en" ? first : second;
  const day = locale === "en" ? second : first;
  const iso = `${year}-${month}-${day}`;

  return isValidBusinessDate(iso) ? iso : null;
}
