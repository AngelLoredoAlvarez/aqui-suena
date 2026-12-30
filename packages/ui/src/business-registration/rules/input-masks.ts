export const BUSINESS_PHONE_MAX_DIGITS = 10;

const BUSINESS_NAME_ALLOWED = /[^\p{L}\s]/gu;
const BUSINESS_NAME_PATTERN = /^[\p{L}\s]+$/u;

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function sanitizePhoneInput(value: string): string {
  return phoneDigits(value).slice(0, BUSINESS_PHONE_MAX_DIGITS);
}

export function formatPhoneMask(value: string): string {
  const digits = sanitizePhoneInput(value);

  if (digits.length === 0) {
    return "";
  }

  if (digits.length <= 3) {
    return `(${digits}`;
  }

  if (digits.length <= 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  }

  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function sanitizeBusinessName(value: string): string {
  return value.replace(BUSINESS_NAME_ALLOWED, "");
}

export function isValidBusinessName(value: string): boolean {
  const trimmed = value.trim();

  return trimmed.length > 0 && BUSINESS_NAME_PATTERN.test(trimmed);
}
