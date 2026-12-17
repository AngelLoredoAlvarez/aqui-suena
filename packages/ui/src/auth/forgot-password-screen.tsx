import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
import { type AuthFieldError, validateEmail } from "@aqui-suena/ui/auth/rules/auth-validation";
import type { AuthPasswordResetRequestError, AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, YStack } from "tamagui";

function recoveryRequestErrorText(
  error: AuthPasswordResetRequestError | null,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  switch (error) {
    case "invalid-email":
      return dictionary.invalidEmail;
    case "too-many-attempts":
      return dictionary.tooManyAttempts;
    case "unknown":
      return dictionary.authGenericError;
    default:
      return null;
  }
}

export function ForgotPasswordScreen({
  variant,
  onSubmit,
  loading = false,
  error = null,
}: {
  variant: AuthVariant;
  onSubmit?: (values: { email: string }) => void;
  loading?: boolean;
  error?: AuthPasswordResetRequestError | null;
}) {
  const { dictionary } = useLocale();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<AuthFieldError | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const alertMessage = recoveryRequestErrorText(error, dictionary);

  const submit = (): void => {
    if (loading) {
      return;
    }

    const next = validateEmail(email);
    setEmailError(next);
    setSubmitted(true);

    if (next === null) {
      onSubmit?.({ email });
    }
  };

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.recoverPasswordTitle}
      titleAlign="center"
      cardWidth={variant === "web" ? 560 : 600}
      testID="forgot-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedLabel
          text={dictionary.forgotPassword}
          color="text"
          fontWeight="700"
          maxFontSize={22}
          minFontSize={14}
          textAlign="center"
        />
        <Text color="muted" fontSize={14} lineHeight={1.45}>
          {dictionary.recoverIntro}
        </Text>
        <AuthTextField
          testID="forgot-email"
          label={dictionary.emailLabel}
          value={email}
          onChangeText={(value) => {
            setEmail(value);

            if (submitted) {
              setEmailError(validateEmail(value));
            }
          }}
          error={submitted ? emailError : null}
          type="email"
          autoComplete="email"
        />
        {alertMessage === null ? null : <AuthAlert message={alertMessage} />}
        <AuthSubmitButton
          testID="auth-forgot-submit"
          label={dictionary.sendCode}
          loadingLabel={dictionary.sendCode}
          loading={loading}
          onPress={submit}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
