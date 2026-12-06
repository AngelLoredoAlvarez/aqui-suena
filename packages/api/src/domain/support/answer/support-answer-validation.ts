import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
  SupportDirectoryEntry,
  SupportEvidenceEntry,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/answer/support-evidence";

export type SupportAnswerValidationInput = {
  readonly evidence: SupportEvidencePack;
  readonly plans: readonly Plan[];
};

export type SupportAnswerValidation = {
  readonly valid: boolean;
  readonly violations: readonly string[];
};

const CURRENCY_PATTERN =
  /(?:\$\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:MXN|mxn|pesos))/g;

const BUSINESS_ID_PATTERN = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

const PHONE_CANDIDATE_PATTERN = /(?:\+?\d[\d\s().-]{5,}\d)/g;

const DATE_PATTERN = /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;

const YEAR_RANGE_PATTERN = /^\d{4}\s*[-–]\s*\d{4}$/;

const TIME_PATTERN = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;

function amounts(text: string): number[] {
  const result: number[] = [];

  for (const match of text.matchAll(CURRENCY_PATTERN)) {
    const raw = match[1] ?? match[2];

    if (raw !== undefined) {
      result.push(Number(raw.replaceAll(",", "")));
    }
  }

  return result;
}

function phoneDigits(text: string): string[] {
  const result: string[] = [];
  const withoutIds = text.replace(BUSINESS_ID_PATTERN, " ");

  for (const match of withoutIds.matchAll(PHONE_CANDIDATE_PATTERN)) {
    const raw = match[0].trim();
    const digits = raw.replace(/\D/g, "");

    if (digits.length < 7 || digits.length > 15) {
      continue;
    }

    if (DATE_PATTERN.test(raw) || YEAR_RANGE_PATTERN.test(raw)) {
      continue;
    }

    result.push(digits);
  }

  return result;
}

function businessIds(text: string): string[] {
  return [...text.matchAll(BUSINESS_ID_PATTERN)].map((match) => match[0].toLowerCase());
}

function times(text: string): string[] {
  const result: string[] = [];

  for (const match of text.matchAll(TIME_PATTERN)) {
    const hour = Number(match[1]);
    const minute = match[2] ?? "00";

    result.push(`${hour}:${minute}`);
  }

  return result;
}

function formatMinute(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  const hour = Math.floor(normalized / 60);
  const mins = normalized % 60;

  return `${hour}:${String(mins).padStart(2, "0")}`;
}

function evidenceText(entry: SupportEvidenceEntry): string {
  return [
    entry.businessName,
    entry.businessAddress ?? "",
    entry.businessPhone ?? "",
    entry.document,
    entry.ocrText ?? "",
    entry.caption ?? "",
    entry.productName ?? "",
    entry.workTitle ?? "",
  ].join(" ");
}

function evidenceAmounts(
  entries: readonly SupportEvidenceEntry[],
  plans: readonly Plan[],
): Set<number> {
  const result = new Set<number>();

  for (const plan of plans) {
    result.add(plan.priceMonthly / 100);
    result.add(plan.priceAnnual / 100);
  }

  for (const entry of entries) {
    if (entry.productPrice !== null) {
      result.add(entry.productPrice / 100);
    }

    for (const amount of amounts(evidenceText(entry))) {
      result.add(amount);
    }
  }

  return result;
}

function directoryText(entry: SupportDirectoryEntry): string {
  return [entry.businessName, entry.businessAddress ?? "", entry.businessPhone ?? ""].join(" ");
}

function evidencePhones(
  entries: readonly SupportEvidenceEntry[],
  directory: readonly SupportDirectoryEntry[],
): string[] {
  const result: string[] = [];

  for (const entry of entries) {
    if (entry.businessPhone !== null) {
      result.push(entry.businessPhone.replace(/\D/g, ""));
    }

    result.push(...phoneDigits(evidenceText(entry)));
  }

  for (const entry of directory) {
    if (entry.businessPhone !== null) {
      result.push(entry.businessPhone.replace(/\D/g, ""));
    }

    result.push(...phoneDigits(directoryText(entry)));
  }

  return result;
}

function clockTime(value: string | null): string | null {
  if (value === null) return null;

  const match = /\b([01]?\d|2[0-3]):([0-5]\d)\b/u.exec(value);

  return match === null ? null : `${Number(match[1])}:${match[2]}`;
}

function evidenceTimes(
  entries: readonly SupportEvidenceEntry[],
  directory: readonly SupportDirectoryEntry[],
): Set<string> {
  const result = new Set<string>();

  for (const entry of entries) {
    for (const hour of entry.hours) {
      result.add(formatMinute(hour.openMinute));
      result.add(formatMinute(hour.closeMinute));
    }

    for (const time of times(evidenceText(entry))) {
      result.add(time);
    }
  }

  for (const entry of directory) {
    for (const hour of entry.hours) {
      result.add(formatMinute(hour.openMinute));
      result.add(formatMinute(hour.closeMinute));
    }

    const currentLocalTime = clockTime(entry.currentLocalTime);

    if (currentLocalTime !== null) result.add(currentLocalTime);

    for (const time of times(entry.closesAt ?? "")) {
      result.add(time);
    }

    for (const time of times(directoryText(entry))) {
      result.add(time);
    }
  }

  return result;
}

function evidenceBusinessIds(
  entries: readonly SupportEvidenceEntry[],
  directory: readonly SupportDirectoryEntry[],
): Set<string> {
  const result = new Set<string>();

  for (const entry of entries) {
    result.add(entry.businessId.toLowerCase());
    result.add(entry.mediaId.toLowerCase());
  }

  for (const entry of directory) {
    result.add(entry.businessId.toLowerCase());
  }

  return result;
}

export function validateSupportAnswer(
  reply: string,
  input: SupportAnswerValidationInput,
): SupportAnswerValidation {
  const violations: string[] = [];
  const directory = input.evidence.directory?.entries ?? [];
  const allowedAmounts = evidenceAmounts(input.evidence.entries, input.plans);
  const allowedPhones = evidencePhones(input.evidence.entries, directory);
  const allowedTimes = evidenceTimes(input.evidence.entries, directory);
  const allowedBusinessIds = evidenceBusinessIds(input.evidence.entries, directory);

  for (const amount of amounts(reply)) {
    if (!allowedAmounts.has(amount)) {
      violations.push(`price:${amount}`);
    }
  }

  for (const phone of phoneDigits(reply)) {
    const known = allowedPhones.some(
      (candidate) => candidate.endsWith(phone) || phone.endsWith(candidate),
    );

    if (!known) {
      violations.push(`phone:${phone}`);
    }
  }

  for (const id of businessIds(reply)) {
    if (!allowedBusinessIds.has(id)) {
      violations.push(`business-id:${id}`);
    }
  }

  for (const time of times(reply)) {
    if (!allowedTimes.has(time)) {
      violations.push(`time:${time}`);
    }
  }

  return { valid: violations.length === 0, violations: [...new Set(violations)] };
}
