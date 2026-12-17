import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { supabaseOAuthCallbackFromUrl } from "@aqui-suena/ui/auth/supabase-auth-client";
import type { AuthOAuthError, AuthSessionStatus } from "@aqui-suena/ui/auth/types";

const OAUTH_ERROR_PARAM = "oauth_error";

export function authEmailFromParam(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

export function webOAuthLoginPath(error: AuthOAuthError): string {
  return `${authRoutes.signIn}?${OAUTH_ERROR_PARAM}=${encodeURIComponent(error)}`;
}

export function webOAuthErrorFromSearch(search: string): AuthOAuthError | null {
  const value = new URLSearchParams(search).get(OAUTH_ERROR_PARAM);

  if (value === null) {
    return null;
  }

  if (value === "cancelled" || value === "too-many-attempts") {
    return value;
  }

  return "unknown";
}

export function webOAuthCallbackDestination({
  callbackUrl,
  status,
}: {
  callbackUrl: string;
  status: AuthSessionStatus;
}): string | null {
  const callback = supabaseOAuthCallbackFromUrl(callbackUrl);

  if (callback.error !== null) {
    return webOAuthLoginPath(callback.error);
  }

  if (status === "loading") {
    return null;
  }

  if (status === "authenticated") {
    return "/";
  }

  return webOAuthLoginPath("unknown");
}
