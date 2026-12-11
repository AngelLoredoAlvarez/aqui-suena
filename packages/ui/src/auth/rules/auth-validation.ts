export const PASSWORD_MIN_LENGTH = 8;

const OTP_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type AuthFieldError =
  | "required"
  | "invalid-email"
  | "password-too-short"
  | "password-mismatch"
  | "code-invalid";

export type AuthFieldErrors = {
  email?: AuthFieldError;
  password?: AuthFieldError;
  confirmation?: AuthFieldError;
  code?: AuthFieldError;
};

export function validateEmail(value: string): AuthFieldError | null {
  const email = value.trim();

  if (email.length === 0) {
    return "required";
  }

  return EMAIL_PATTERN.test(email) ? null : "invalid-email";
}

export function validatePassword(value: string): AuthFieldError | null {
  if (value.length === 0) {
    return "required";
  }

  return value.length < PASSWORD_MIN_LENGTH ? "password-too-short" : null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): AuthFieldError | null {
  if (confirmation.length === 0) {
    return "required";
  }

  return confirmation === password ? null : "password-mismatch";
}

export function validateOtpCode(value: string): AuthFieldError | null {
  if (value.length === 0) {
    return "required";
  }

  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(value) ? null : "code-invalid";
}

function put(
  errors: AuthFieldErrors,
  field: keyof AuthFieldErrors,
  error: AuthFieldError | null,
): void {
  if (error !== null) {
    errors[field] = error;
  }
}

export function validateLogin(values: { email: string; password: string }): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  put(errors, "email", validateEmail(values.email));
  put(errors, "password", validatePassword(values.password));

  return errors;
}

export function validateRegistration(values: {
  email: string;
  password: string;
  confirmation: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  put(errors, "email", validateEmail(values.email));
  put(errors, "password", validatePassword(values.password));
  put(errors, "confirmation", validatePasswordConfirmation(values.password, values.confirmation));

  return errors;
}

export function validateNewPassword(values: {
  password: string;
  confirmation: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  put(errors, "password", validatePassword(values.password));
  put(errors, "confirmation", validatePasswordConfirmation(values.password, values.confirmation));

  return errors;
}
