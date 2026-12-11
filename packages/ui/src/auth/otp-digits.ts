export type OtpDigits = readonly [string, string, string, string, string, string];

export const OTP_LENGTH = 6;

export function emptyOtpDigits(): OtpDigits {
  return ["", "", "", "", "", ""];
}

export function otpDigitsFromString(value: string): OtpDigits {
  const digits = value.replace(/\D/g, "").slice(0, OTP_LENGTH).split("");

  return Array.from(
    { length: OTP_LENGTH },
    (_, index) => digits[index] ?? "",
  ) as unknown as OtpDigits;
}

export function otpDigitsToString(digits: OtpDigits): string {
  return digits.join("");
}

export function isOtpComplete(digits: OtpDigits): boolean {
  return digits.every((digit) => /^\d$/.test(digit));
}
