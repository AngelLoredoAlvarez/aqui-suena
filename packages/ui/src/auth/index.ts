export { AuthAlert } from "@aqui-suena/ui/auth/auth-alert";
export { AuthDivider } from "@aqui-suena/ui/auth/auth-divider";
export { AuthLegalNotice } from "@aqui-suena/ui/auth/auth-legal-notice";
export { AuthLinkButton } from "@aqui-suena/ui/auth/auth-link-button";
export { AuthOtpInput } from "@aqui-suena/ui/auth/auth-otp-input";
export { AuthPasswordField } from "@aqui-suena/ui/auth/auth-password-field";
export { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
export { AuthScrollView } from "@aqui-suena/ui/auth/auth-scroll-view";
export {
  type AuthSessionContextValue,
  AuthSessionProvider,
  useAuthSession,
} from "@aqui-suena/ui/auth/auth-session";
export { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
export { AuthSuccessPanel } from "@aqui-suena/ui/auth/auth-success-panel";
export { AuthTabs } from "@aqui-suena/ui/auth/auth-tabs";
export { AuthTextField } from "@aqui-suena/ui/auth/auth-text-field";
export { ForgotPasswordScreen } from "@aqui-suena/ui/auth/forgot-password-screen";
export { type LoginError, LoginScreen } from "@aqui-suena/ui/auth/login-screen";
export {
  emptyOtpDigits,
  isOtpComplete,
  OTP_LENGTH,
  type OtpDigits,
  otpDigitsFromString,
  otpDigitsToString,
} from "@aqui-suena/ui/auth/otp-digits";
export { PasswordUpdatedScreen } from "@aqui-suena/ui/auth/password-updated-screen";
export { RecoverySentScreen } from "@aqui-suena/ui/auth/recovery-sent-screen";
export { RegisterScreen } from "@aqui-suena/ui/auth/register-screen";
export { ResetPasswordScreen } from "@aqui-suena/ui/auth/reset-password-screen";
export {
  authEmailPath,
  authPostForgotPasswordPath,
  authPostOAuthPath,
  authPostPasswordUpdatePath,
  authPostRegisterPath,
  authPostVerifyPath,
  authRoutes,
} from "@aqui-suena/ui/auth/routes";
export {
  type AuthFieldError,
  type AuthFieldErrors,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateLogin,
  validateNewPassword,
  validateOtpCode,
  validatePassword,
  validatePasswordConfirmation,
  validateRegistration,
} from "@aqui-suena/ui/auth/rules/auth-validation";
export { SocialAuthButtons } from "@aqui-suena/ui/auth/social-auth-buttons";
export {
  authOAuthErrorFromSupabase,
  authPasswordResetRequestErrorFromSupabase,
  authResendErrorFromSupabase,
  authSessionSnapshotFromSupabase,
  authSignInErrorFromSupabase,
  authSignUpErrorFromSupabase,
  authUpdatePasswordErrorFromSupabase,
  authVerifyOtpErrorFromSupabase,
  createSupabaseAuthSessionClient,
  type SupabaseAuthLike,
  type SupabaseAuthSessionClientOptions,
  type SupabaseOAuthCallback,
  type SupabaseOAuthOpenSession,
  type SupabaseOAuthOptions,
  type SupabaseOAuthSessionResult,
  type SupabaseSessionLike,
  supabaseOAuthCallbackFromUrl,
} from "@aqui-suena/ui/auth/supabase-auth-client";
export type {
  AuthOAuthError,
  AuthOAuthProvider,
  AuthPasswordCredentials,
  AuthPasswordResetRequestError,
  AuthResendError,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSessionStatus,
  AuthSessionUser,
  AuthSignInError,
  AuthSignUpCredentials,
  AuthSignUpError,
  AuthSignUpLocale,
  AuthSignUpResult,
  AuthTab,
  AuthUpdatePasswordError,
  AuthVariant,
  AuthVerifyOtpCredentials,
  AuthVerifyOtpError,
  AuthVerifyOtpResult,
} from "@aqui-suena/ui/auth/types";
export { type AuthCountdown, useAuthCountdown } from "@aqui-suena/ui/auth/use-auth-countdown";
export { type VerifyEmailError, VerifyEmailScreen } from "@aqui-suena/ui/auth/verify-email-screen";
