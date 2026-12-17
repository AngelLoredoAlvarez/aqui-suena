import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthDivider } from "@aqui-suena/ui/auth/auth-divider";
import { AuthLegalNotice } from "@aqui-suena/ui/auth/auth-legal-notice";
import { AuthPasswordField } from "@aqui-suena/ui/auth/auth-password-field";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { AuthTabs } from "@aqui-suena/ui/auth/auth-tabs";
import { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
import {
  type AuthFieldErrors,
  validateRegistration,
} from "@aqui-suena/ui/auth/rules/auth-validation";
import { SocialAuthButtons, socialAuthErrorMessage } from "@aqui-suena/ui/auth/social-auth-buttons";
import type {
  AuthOAuthError,
  AuthOAuthProvider,
  AuthSignUpError,
  AuthVariant,
} from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

function registerErrorText(
  error: AuthSignUpError | null,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  switch (error) {
    case "email-in-use":
      return dictionary.emailAlreadyRegistered;
    case "invalid-email":
      return dictionary.invalidEmail;
    case "weak-password":
      return dictionary.weakPassword;
    case "too-many-attempts":
      return dictionary.tooManyAttempts;
    case "unknown":
      return dictionary.authGenericError;
    default:
      return null;
  }
}

export function RegisterScreen({
  variant,
  onSubmit,
  onGoogle,
  onFacebook,
  onSignIn,
  onTerms,
  onPrivacy,
  loading = false,
  error = null,
  socialLoading = null,
  socialError = null,
}: {
  variant: AuthVariant;
  onSubmit?: (values: { email: string; password: string; confirmation: string }) => void;
  onGoogle?: () => void;
  onFacebook?: () => void;
  onSignIn?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  loading?: boolean;
  error?: AuthSignUpError | null;
  socialLoading?: AuthOAuthProvider | null;
  socialError?: AuthOAuthError | null;
}) {
  const { dictionary } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const alertMessage =
    registerErrorText(error, dictionary) ?? socialAuthErrorMessage(socialError, dictionary);

  const validate = (values: { email: string; password: string; confirmation: string }): void => {
    if (submitted) {
      setErrors(validateRegistration(values));
    }
  };

  const submit = (): void => {
    if (loading) {
      return;
    }

    const next = validateRegistration({ email, password, confirmation });
    setErrors(next);
    setSubmitted(true);

    if (Object.keys(next).length === 0) {
      onSubmit?.({ email, password, confirmation });
    }
  };

  const emailField = (
    <AuthTextField
      testID="register-email"
      label={dictionary.emailLabel}
      value={email}
      onChangeText={(value) => {
        setEmail(value);
        validate({ email: value, password, confirmation });
      }}
      error={submitted ? errors.email : null}
      type="email"
      autoComplete="email"
    />
  );

  const passwordField = (
    <AuthPasswordField
      testID="register-password"
      label={dictionary.passwordLabel}
      value={password}
      onChangeText={(value) => {
        setPassword(value);
        validate({ email, password: value, confirmation });
      }}
      error={submitted ? errors.password : null}
      autoComplete="new-password"
    />
  );

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.createAccount}
      titleAlign="center"
      cardWidth={variant === "tablet" ? 600 : undefined}
      testID="register-screen"
    >
      <YStack width="100%" gap={10}>
        <AuthTabs active="createAccount" onChange={(tab) => tab === "signIn" && onSignIn?.()} />
        <SocialAuthButtons onGoogle={onGoogle} onFacebook={onFacebook} loading={socialLoading} />
        <AuthDivider />
        {variant === "tablet" ? (
          <XStack testID="register-credentials-row" width="100%" gap={10} items="flex-start">
            <YStack flex={1} minW={0}>
              {emailField}
            </YStack>
            <YStack flex={1} minW={0}>
              {passwordField}
            </YStack>
          </XStack>
        ) : (
          <>
            {emailField}
            {passwordField}
          </>
        )}
        <AuthPasswordField
          testID="register-confirmation"
          label={dictionary.confirmPasswordLabel}
          value={confirmation}
          onChangeText={(value) => {
            setConfirmation(value);
            validate({ email, password, confirmation: value });
          }}
          error={submitted ? errors.confirmation : null}
          autoComplete="new-password"
        />
        <Text color="muted" fontSize={13} lineHeight={1.45}>
          {dictionary.emailUsageHint}
        </Text>
        {alertMessage === null ? null : <AuthAlert message={alertMessage} />}
        <AuthSubmitButton
          testID="auth-register-submit"
          label={dictionary.createAccount}
          loadingLabel={dictionary.creatingAccount}
          loading={loading}
          onPress={submit}
        />
        <AuthLegalNotice onTerms={onTerms} onPrivacy={onPrivacy} />
      </YStack>
    </AuthScreenLayout>
  );
}
