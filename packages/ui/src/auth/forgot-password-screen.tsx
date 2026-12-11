import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
import { type AuthFieldError, validateEmail } from "@aqui-suena/ui/auth/rules/auth-validation";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, YStack } from "tamagui";

export function ForgotPasswordScreen({
  variant,
  onSubmit,
  loading = false,
}: {
  variant: AuthVariant;
  onSubmit?: (values: { email: string }) => void;
  loading?: boolean;
}) {
  const { dictionary } = useLocale();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<AuthFieldError | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = (): void => {
    if (loading) {
      return;
    }

    const next = validateEmail(email);
    setError(next);
    setSubmitted(true);

    if (next === null) {
      onSubmit?.({ email });
    }
  };

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.recoverPasswordTitle}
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
              setError(validateEmail(value));
            }
          }}
          error={submitted ? error : null}
          type="email"
          autoComplete="email"
        />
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
