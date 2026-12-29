import type {
  AuthOAuthError,
  AuthPasswordResetRequestError,
  AuthSignUpResult,
  AuthUpdatePasswordError,
  AuthVerifyOtpResult,
} from "@aqui-suena/ui/auth/types";
import { businessRegistrationRoutes } from "@aqui-suena/ui/business-registration/routes";

export const authRoutes = {
  signIn: "/login",
  createAccount: "/register",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  recoverySent: "/recovery-sent",
  resetPassword: "/reset-password",
  passwordUpdated: "/password-updated",
  oauthCallback: "/auth/callback",
} as const;

export function authEmailPath(route: string, email: string): string {
  return `${route}?email=${encodeURIComponent(email)}`;
}

const authLandingPath = "/";

const authPostCreateAccountPath = businessRegistrationRoutes.category;

export function authPostRegisterPath(result: AuthSignUpResult, email: string): string | null {
  if (result.status === "error") {
    return null;
  }

  if (result.status === "authenticated") {
    return authPostCreateAccountPath;
  }

  return authEmailPath(authRoutes.verifyEmail, email.trim());
}

export function authPostVerifyPath(result: AuthVerifyOtpResult): string | null {
  return result.status === "verified" ? authPostCreateAccountPath : null;
}

export function authPostOAuthPath(failure: AuthOAuthError | null): string | null {
  return failure === null ? authLandingPath : null;
}

export function authPostForgotPasswordPath(
  failure: AuthPasswordResetRequestError | null,
  email: string,
): string | null {
  return failure === null ? authEmailPath(authRoutes.recoverySent, email.trim()) : null;
}

export function authPostPasswordUpdatePath(failure: AuthUpdatePasswordError | null): string | null {
  return failure === null ? authRoutes.passwordUpdated : null;
}
