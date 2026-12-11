import {
  type AuthFieldError,
  PASSWORD_MIN_LENGTH,
} from "@aqui-suena/ui/auth/rules/auth-validation";
import type { Dictionary } from "@aqui-suena/ui/i18n";

export function fieldErrorText(error: AuthFieldError, dictionary: Dictionary): string {
  switch (error) {
    case "required":
      return dictionary.requiredField;
    case "invalid-email":
      return dictionary.invalidEmail;
    case "password-too-short":
      return dictionary.passwordTooShort(PASSWORD_MIN_LENGTH);
    case "password-mismatch":
      return dictionary.passwordMismatch;
    case "code-invalid":
      return dictionary.codeRequired;
  }
}
