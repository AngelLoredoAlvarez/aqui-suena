import { OTP_LENGTH, type OtpDigits } from "@aqui-suena/ui/auth/otp-digits";
import type { AuthFieldError } from "@aqui-suena/ui/auth/rules/auth-validation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useRef } from "react";
import { Input, type TamaguiElement, XStack } from "tamagui";

export function AuthOtpInput({
  digits,
  onChange,
  error,
  disabled = false,
  testID = "auth-otp",
}: {
  digits: OtpDigits;
  onChange: (digits: OtpDigits) => void;
  error?: AuthFieldError | null;
  disabled?: boolean;
  testID?: string;
}) {
  const { dictionary } = useLocale();
  const refs = useRef<(TamaguiElement | null)[]>([]);
  const invalid = error !== null && error !== undefined;

  const focus = (index: number): void => {
    const target = refs.current[index] as unknown as { focus?: () => void } | null;
    target?.focus?.();
  };

  const commit = (index: number, raw: string): void => {
    const typed = raw.replace(/\D/g, "");

    if (typed.length === 0) {
      const next = [...digits];
      next[index] = "";
      onChange(next as unknown as OtpDigits);
      return;
    }

    const next = [...digits];

    for (let offset = 0; offset < typed.length && index + offset < OTP_LENGTH; offset += 1) {
      next[index + offset] = typed[offset] ?? "";
    }

    onChange(next as unknown as OtpDigits);
    focus(Math.min(index + typed.length, OTP_LENGTH - 1));
  };

  return (
    <XStack width="100%" gap={8}>
      {digits.map((digit, index) => (
        <Input
          key={`otp-${index + 1}`}
          ref={(node) => {
            refs.current[index] = node;
          }}
          testID={`${testID}-${index + 1}`}
          aria-label={dictionary.otpDigitLabel(index + 1)}
          aria-invalid={invalid ? "true" : undefined}
          value={digit}
          onChangeText={(value) => commit(index, value)}
          onKeyPress={(event) => {
            const key = (event.nativeEvent as { key?: string }).key;

            if (key === "Backspace" && digit.length === 0 && index > 0) {
              focus(index - 1);
            }
          }}
          disabled={disabled}
          maxLength={OTP_LENGTH}
          keyboardType="number-pad"
          textAlign="center"
          flex={1}
          minW={0}
          height={56}
          p={0}
          bg="surface2"
          color="text"
          fontSize={22}
          fontWeight="700"
          borderWidth={1}
          borderColor={invalid ? "error" : "borderColor"}
          rounded={14}
        />
      ))}
    </XStack>
  );
}
