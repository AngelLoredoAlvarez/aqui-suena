import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthLinkButton } from "@aqui-suena/ui/auth/auth-link-button";
import { AuthOtpInput } from "@aqui-suena/ui/auth/auth-otp-input";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { fieldErrorText } from "@aqui-suena/ui/auth/field-error-text";
import { emptyOtpDigits, type OtpDigits, otpDigitsToString } from "@aqui-suena/ui/auth/otp-digits";
import { type AuthFieldError, validateOtpCode } from "@aqui-suena/ui/auth/rules/auth-validation";
import type { AuthVariant, AuthVerifyOtpError } from "@aqui-suena/ui/auth/types";
import { useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, YStack } from "tamagui";

export type VerifyEmailError = AuthVerifyOtpError;

function verifyEmailErrorText(
  error: VerifyEmailError | null,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (error === "invalid-code") {
    return dictionary.codeInvalid;
  }

  return error === "expired" ? dictionary.codeExpired : null;
}

function otpErrorText(
  error: AuthFieldError | null,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (error === null) {
    return null;
  }

  return error === "required" ? dictionary.codeRequired : fieldErrorText(error, dictionary);
}

export function VerifyEmailScreen({
  variant,
  email,
  title,
  titleAlign = "left",
  onVerify,
  onResend,
  loading = false,
  resending = false,
  error = null,
  resendSeconds = 45,
}: {
  variant: AuthVariant;
  email: string;
  title?: string;
  titleAlign?: "left" | "center" | "right";
  onVerify?: (code: string) => void;
  onResend?: () => void;
  loading?: boolean;
  resending?: boolean;
  error?: VerifyEmailError | null;
  resendSeconds?: number;
}) {
  const { dictionary } = useLocale();
  const [digits, setDigits] = useState<OtpDigits>(emptyOtpDigits());
  const [codeError, setCodeError] = useState<AuthFieldError | null>(null);
  const [resendCycle, setResendCycle] = useState(0);

  const countdown = useAuthCountdown(resendSeconds, resendSeconds > 0, resendCycle);
  const serverError = verifyEmailErrorText(error, dictionary);
  const localError = otpErrorText(codeError, dictionary);
  const alertMessage = serverError ?? localError;

  const submit = (): void => {
    if (loading) {
      return;
    }

    const nextError = validateOtpCode(otpDigitsToString(digits));
    setCodeError(nextError);

    if (nextError === null) {
      onVerify?.(otpDigitsToString(digits));
    }
  };

  const resend = (): void => {
    if (resending) {
      return;
    }

    setResendCycle((value) => value + 1);

    onResend?.();
  };

  return (
    <AuthScreenLayout
      variant={variant}
      title={title ?? dictionary.verifyEmailTitle}
      titleAlign={titleAlign}
      cardWidth={variant === "web" ? 560 : 600}
      testID="verify-email-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedLabel
          text={dictionary.enterCode}
          color="text"
          fontWeight="700"
          maxFontSize={18}
          minFontSize={12}
        />
        <Text color="muted" fontSize={14} lineHeight={1.45}>
          {dictionary.codeSentTo(email)}
        </Text>
        <AuthOtpInput
          digits={digits}
          onChange={(next) => {
            setDigits(next);
            setCodeError(null);
          }}
          error={codeError ?? (error === null ? null : "code-invalid")}
          disabled={loading}
        />
        {alertMessage === null ? null : <AuthAlert message={alertMessage} />}
        {countdown.remaining > 0 ? (
          <AuthLinkButton
            testID="auth-resend-countdown"
            label={dictionary.resendCodeIn(countdown.formatted)}
            disabled
          />
        ) : (
          <AuthLinkButton
            testID="auth-resend"
            label={dictionary.resendCode}
            disabled={resending}
            onPress={resend}
          />
        )}
        <AuthSubmitButton
          testID="auth-verify-submit"
          label={dictionary.verifyAction}
          loadingLabel={dictionary.verifyAction}
          loading={loading}
          onPress={submit}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
