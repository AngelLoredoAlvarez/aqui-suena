export const BUSINESS_PAYMENT_METHODS = ["card", "cash", "spei"] as const;

export type BusinessPaymentMethod = (typeof BUSINESS_PAYMENT_METHODS)[number];

export type BusinessCardForm = {
  readonly number: string;
  readonly name: string;
  readonly expiry: string;
  readonly cvv: string;
};

export type BusinessPaymentSubmission =
  | { readonly method: "card"; readonly card: BusinessCardForm }
  | { readonly method: "cash" | "spei" };

export type BusinessCardFieldErrors = {
  number?: "required" | "invalid";
  name?: "required";
  expiry?: "required" | "invalid";
  cvv?: "required" | "invalid";
};

export type BusinessPaymentResultMode =
  | "success"
  | "cash-reference"
  | "spei-reference"
  | "card-redirect"
  | "pending"
  | "declined"
  | "expired"
  | "refunded";

export function sanitizeBusinessCardNumber(value: string): string {
  return value.replace(/\D/g, "").slice(0, 19);
}

export function formatBusinessCardNumber(value: string): string {
  return sanitizeBusinessCardNumber(value).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function sanitizeBusinessCardExpiry(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

export function formatBusinessCardExpiry(value: string): string {
  const digits = sanitizeBusinessCardExpiry(value);

  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function sanitizeBusinessCardCvv(value: string): string {
  return value.replace(/\D/g, "").slice(0, 4);
}

export function parseBusinessCardExpiry(
  value: string,
): { readonly expMonth: string; readonly expYear: string } | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());

  if (match === null) {
    return null;
  }

  const monthText = match[1];
  const yearText = match[2];

  if (monthText === undefined || yearText === undefined) {
    return null;
  }

  const month = Number(monthText);

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }

  return { expMonth: monthText, expYear: `${2000 + Number(yearText)}` };
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);

    if (double) {
      digit *= 2;

      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    double = !double;
  }

  return sum % 10 === 0;
}

export function validateBusinessCardForm(form: BusinessCardForm): BusinessCardFieldErrors {
  const errors: BusinessCardFieldErrors = {};
  const number = sanitizeBusinessCardNumber(form.number);

  if (number.length === 0) {
    errors.number = "required";
  } else if (number.length < 13 || number.length > 19 || !passesLuhn(number)) {
    errors.number = "invalid";
  }

  if (form.name.trim().length === 0) {
    errors.name = "required";
  }

  if (form.expiry.trim().length === 0) {
    errors.expiry = "required";
  } else if (parseBusinessCardExpiry(form.expiry) === null) {
    errors.expiry = "invalid";
  }

  const cvv = sanitizeBusinessCardCvv(form.cvv);

  if (cvv.length === 0) {
    errors.cvv = "required";
  } else if (cvv.length < 3) {
    errors.cvv = "invalid";
  }

  return errors;
}

export function createBusinessPaymentIdempotencyKey({
  now = Date.now(),
  random = Math.random,
  prefix = "reg",
}: {
  readonly now?: number;
  readonly random?: () => number;
  readonly prefix?: string;
} = {}): string {
  const suffix = Math.floor(random() * 0xffffffff).toString(36);

  return `${prefix}-${now.toString(36)}-${suffix}`;
}

export function businessPaymentResultMode(payment: {
  readonly status: string;
  readonly method: string;
  readonly nextActionUrl?: string | null;
}): BusinessPaymentResultMode {
  if (payment.status === "completed") {
    return "success";
  }

  if (payment.status === "failed") {
    return "declined";
  }

  if (payment.status === "expired") {
    return "expired";
  }

  if (payment.status === "refunded") {
    return "refunded";
  }

  if (payment.method === "cash") {
    return "cash-reference";
  }

  if (payment.method === "spei") {
    return "spei-reference";
  }

  return payment.nextActionUrl ? "card-redirect" : "pending";
}
