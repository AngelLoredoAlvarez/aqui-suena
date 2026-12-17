import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthPasswordField } from "@aqui-suena/ui/auth/auth-password-field";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import {
  type AuthFieldErrors,
  validateNewPassword,
} from "@aqui-suena/ui/auth/rules/auth-validation";
import type { AuthUpdatePasswordError, AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Text, YStack } from "tamagui";

function updatePasswordErrorText(
  error: AuthUpdatePasswordError | null,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  switch (error) {
    case "weak-password":
      return dictionary.weakPassword;
    case "unknown":
      return dictionary.authGenericError;
    default:
      return null;
  }
}

export function ResetPasswordScreen({
  variant,
  onSubmit,
  loading = false,
  error = null,
}: {
  variant: AuthVariant;
  onSubmit?: (values: { password: string; confirmation: string }) => void;
  loading?: boolean;
  error?: AuthUpdatePasswordError | null;
}) {
  const { dictionary } = useLocale();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const alertMessage = updatePasswordErrorText(error, dictionary);

  const validate = (values: { password: string; confirmation: string }): void => {
    if (submitted) {
      setErrors(validateNewPassword(values));
    }
  };

  const submit = (): void => {
    if (loading) {
      return;
    }

    const next = validateNewPassword({ password, confirmation });
    setErrors(next);
    setSubmitted(true);

    if (Object.keys(next).length === 0) {
      onSubmit?.({ password, confirmation });
    }
  };

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.newPasswordTitle}
      cardWidth={variant === "web" ? 560 : 600}
      testID="reset-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedLabel
          text={dictionary.newPasswordHeading}
          color="text"
          fontWeight="700"
          maxFontSize={18}
          minFontSize={12}
        />
        <Text color="muted" fontSize={14} lineHeight={1.45}>
          {dictionary.newPasswordIntro}
        </Text>
        <AuthPasswordField
          testID="reset-password"
          label={dictionary.newPasswordTitle}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            validate({ password: value, confirmation });
          }}
          error={submitted ? errors.password : null}
          autoComplete="new-password"
        />
        <AuthPasswordField
          testID="reset-confirmation"
          label={dictionary.confirmPasswordLabel}
          value={confirmation}
          onChangeText={(value) => {
            setConfirmation(value);
            validate({ password, confirmation: value });
          }}
          error={submitted ? errors.confirmation : null}
          autoComplete="new-password"
        />
        {alertMessage === null ? null : <AuthAlert message={alertMessage} />}
        <AuthSubmitButton
          testID="auth-reset-submit"
          label={dictionary.savePassword}
          loadingLabel={dictionary.savingPassword}
          loading={loading}
          onPress={submit}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
