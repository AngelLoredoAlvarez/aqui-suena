import { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
import { AuthDivider } from "@aqui-suena/ui/auth/auth-divider";
import { AuthLegalNotice } from "@aqui-suena/ui/auth/auth-legal-notice";
import { AuthLinkButton } from "@aqui-suena/ui/auth/auth-link-button";
import { AuthPasswordField } from "@aqui-suena/ui/auth/auth-password-field";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { AuthTabs } from "@aqui-suena/ui/auth/auth-tabs";
import { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
import { type AuthFieldErrors, validateLogin } from "@aqui-suena/ui/auth/rules/auth-validation";
import { SocialAuthButtons, socialAuthErrorMessage } from "@aqui-suena/ui/auth/social-auth-buttons";
import type {
  AuthOAuthError,
  AuthOAuthProvider,
  AuthSignInError,
  AuthVariant,
} from "@aqui-suena/ui/auth/types";
import { useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useState } from "react";
import { YStack } from "tamagui";

export type LoginError = AuthSignInError;

export function LoginScreen({
  variant,
  onSubmit,
  onGoogle,
  onFacebook,
  onCreateAccount,
  onForgotPassword,
  onTerms,
  onPrivacy,
  loading = false,
  error = null,
  socialLoading = null,
  socialError = null,
  blockedSeconds = 0,
}: {
  variant: AuthVariant;
  onSubmit?: (values: { email: string; password: string }) => void;
  onGoogle?: () => void;
  onFacebook?: () => void;
  onCreateAccount?: () => void;
  onForgotPassword?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  loading?: boolean;
  error?: LoginError | null;
  socialLoading?: AuthOAuthProvider | null;
  socialError?: AuthOAuthError | null;
  blockedSeconds?: number;
}) {
  const { dictionary } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const blocked = blockedSeconds > 0;
  const countdown = useAuthCountdown(blockedSeconds, blocked);
  const blockedLabel = dictionary.tryAgainIn(countdown.formatted);
  const socialAlertMessage = socialAuthErrorMessage(socialError, dictionary);
  let alertMessage: string | null = null;

  if (blocked) {
    alertMessage = dictionary.tooManyAttempts;
  } else if (error === "invalid-credentials") {
    alertMessage = dictionary.invalidCredentials;
  } else if (socialAlertMessage !== null) {
    alertMessage = socialAlertMessage;
  }

  const updateEmail = (value: string): void => {
    setEmail(value);

    if (submitted) {
      setErrors(validateLogin({ email: value, password }));
    }
  };

  const updatePassword = (value: string): void => {
    setPassword(value);

    if (submitted) {
      setErrors(validateLogin({ email, password: value }));
    }
  };

  const submit = (): void => {
    if (loading || blocked) {
      return;
    }

    const next = validateLogin({ email, password });
    setErrors(next);
    setSubmitted(true);

    if (Object.keys(next).length === 0) {
      onSubmit?.({ email, password });
    }
  };

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.myBusinesses}
      titleAlign="center"
      testID="login-screen"
    >
      <YStack width="100%" gap={10}>
        <AuthTabs
          active="signIn"
          onChange={(tab) => tab === "createAccount" && onCreateAccount?.()}
        />
        <SocialAuthButtons onGoogle={onGoogle} onFacebook={onFacebook} loading={socialLoading} />
        <AuthDivider />
        <AuthTextField
          testID="login-email"
          label={dictionary.emailLabel}
          value={email}
          onChangeText={updateEmail}
          error={submitted ? errors.email : null}
          type="email"
          autoComplete="email"
          onBlur={() => submitted && setErrors(validateLogin({ email, password }))}
        />
        <AuthPasswordField
          testID="login-password"
          label={dictionary.passwordLabel}
          value={password}
          onChangeText={updatePassword}
          error={submitted ? errors.password : null}
          autoComplete="current-password"
        />
        {alertMessage === null ? null : <AuthAlert message={alertMessage} />}
        <YStack minH={0}>
          <AuthLinkButton label={dictionary.forgotPassword} onPress={onForgotPassword} />
        </YStack>
        <AuthSubmitButton
          testID="auth-login-submit"
          label={blocked ? blockedLabel : dictionary.signIn}
          loadingLabel={dictionary.signingIn}
          loading={loading}
          disabled={blocked}
          onPress={submit}
        />
        <AuthLegalNotice onTerms={onTerms} onPrivacy={onPrivacy} />
      </YStack>
    </AuthScreenLayout>
  );
}
