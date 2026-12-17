import type { LayoutVariant } from "@aqui-suena/config/breakpoints";

export type AuthVariant = LayoutVariant;

export type AuthTab = "signIn" | "createAccount";

export type AuthSignInError = "invalid-credentials" | "too-many-attempts";

export type AuthOAuthProvider = "google" | "facebook";

export type AuthOAuthError = "cancelled" | "too-many-attempts" | "unknown";

export type AuthSignUpError =
  | "email-in-use"
  | "invalid-email"
  | "weak-password"
  | "too-many-attempts"
  | "unknown";

export type AuthVerifyOtpError = "invalid-code" | "expired";

export type AuthResendError = "too-many-attempts" | "unknown";

export type AuthPasswordResetRequestError = "invalid-email" | "too-many-attempts" | "unknown";

export type AuthUpdatePasswordError = "weak-password" | "unknown";

export type AuthSessionStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthSessionUser = {
  readonly id: string;
  readonly email: string | null;
};

export type AuthSessionSnapshot = {
  readonly status: AuthSessionStatus;
  readonly accessToken: string | null;
  readonly user: AuthSessionUser | null;
};

export type AuthPasswordCredentials = {
  readonly email: string;
  readonly password: string;
};

export type AuthSignUpLocale = "es" | "en";

export type AuthSignUpCredentials = AuthPasswordCredentials & {
  readonly locale?: AuthSignUpLocale;
};

export type AuthVerifyOtpCredentials = {
  readonly email: string;
  readonly token: string;
};

export type AuthSignUpResult =
  | {
      readonly status: "verification-required";
    }
  | {
      readonly status: "authenticated";
      readonly session: AuthSessionSnapshot;
    }
  | {
      readonly status: "error";
      readonly error: AuthSignUpError;
    };

export type AuthVerifyOtpResult =
  | {
      readonly status: "verified";
      readonly session: AuthSessionSnapshot;
    }
  | {
      readonly status: "error";
      readonly error: AuthVerifyOtpError;
    };

export interface AuthSessionClient {
  getSession(): Promise<AuthSessionSnapshot>;
  onAuthStateChange(listener: (snapshot: AuthSessionSnapshot) => void): () => void;
  signInWithPassword(credentials: AuthPasswordCredentials): Promise<AuthSignInError | null>;
  signInWithOAuth(provider: AuthOAuthProvider): Promise<AuthOAuthError | null>;
  signUp(credentials: AuthSignUpCredentials): Promise<AuthSignUpResult>;
  verifyOtp(credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult>;
  resend(email: string): Promise<AuthResendError | null>;
  requestPasswordReset(email: string): Promise<AuthPasswordResetRequestError | null>;
  verifyRecoveryOtp(credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult>;
  updatePassword(password: string): Promise<AuthUpdatePasswordError | null>;
  signOut(): Promise<void>;
}
