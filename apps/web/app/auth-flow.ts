import type { AuthSignUpResult, AuthVerifyOtpResult } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";

const authLandingPath = "/";

export function authPostRegisterPath(result: AuthSignUpResult, email: string): string | null {
  if (result.status === "error") {
    return null;
  }

  if (result.status === "authenticated") {
    return authLandingPath;
  }

  return authEmailPath(authRoutes.verifyEmail, email.trim());
}

export function authPostVerifyPath(result: AuthVerifyOtpResult): string | null {
  return result.status === "verified" ? authLandingPath : null;
}
