import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
  SupportEvidenceEntry,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/support-evidence";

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

const PHONE_PATTERN = /(?:\+?52[\s.-]?)?(?:1[\s.-]?)?\d{2,3}[\s.-]?\d{3,4}[\s.-]?\d{4}/g;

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

  for (const match of text.matchAll(PHONE_PATTERN)) {
    const digits = match[0].replace(/\D/g, "");

    if (digits.length >= 10) {
      result.push(digits);
    }
  }

  return result;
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

function evidencePhones(entries: readonly SupportEvidenceEntry[]): string[] {
  const result: string[] = [];

  for (const entry of entries) {
    if (entry.businessPhone !== null) {
      result.push(entry.businessPhone.replace(/\D/g, ""));
    }

    result.push(...phoneDigits(evidenceText(entry)));
  }

  return result;
}

function evidenceTimes(entries: readonly SupportEvidenceEntry[]): Set<string> {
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

  return result;
}

export function validateSupportAnswer(
  reply: string,
  input: SupportAnswerValidationInput,
): SupportAnswerValidation {
  const violations: string[] = [];
  const allowedAmounts = evidenceAmounts(input.evidence.entries, input.plans);
  const allowedPhones = evidencePhones(input.evidence.entries);
  const allowedTimes = evidenceTimes(input.evidence.entries);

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

  for (const time of times(reply)) {
    if (!allowedTimes.has(time)) {
      violations.push(`time:${time}`);
    }
  }

  return { valid: violations.length === 0, violations: [...new Set(violations)] };
}
