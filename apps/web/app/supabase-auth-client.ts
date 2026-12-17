import { authRoutes } from "@aqui-suena/ui/auth/routes";
import {
  createSupabaseAuthSessionClient,
  type SupabaseAuthLike,
} from "@aqui-suena/ui/auth/supabase-auth-client";
import type { AuthSessionClient } from "@aqui-suena/ui/auth/types";
import { createClient } from "@supabase/supabase-js";

export type SupabaseAuthConfig = {
  readonly url: string;
  readonly anonKey: string;
};

export function resolveSupabaseAuthConfig(
  env: Record<string, string | undefined> = process.env,
): SupabaseAuthConfig | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (url.length === 0 || anonKey.length === 0) {
    return null;
  }

  return { url, anonKey };
}

export type WebSupabaseClientOptions = {
  readonly auth: {
    readonly persistSession: boolean;
    readonly autoRefreshToken: boolean;
    readonly detectSessionInUrl: boolean;
    readonly flowType: "pkce";
  };
};

export type WebSupabaseClientFactory = (
  url: string,
  anonKey: string,
  options: WebSupabaseClientOptions,
) => SupabaseAuthLike;

export function resolveWebOAuthRedirectTo(origin: string): string {
  const normalized = origin.trim().replace(/\/+$/, "");

  if (normalized.length === 0) {
    return authRoutes.oauthCallback;
  }

  return `${normalized}${authRoutes.oauthCallback}`;
}

export function createWebAuthSessionClient({
  config = resolveSupabaseAuthConfig(),
  origin,
  createSupabase = createClient,
}: {
  config?: SupabaseAuthConfig | null;
  origin: string;
  createSupabase?: WebSupabaseClientFactory;
}): AuthSessionClient | null {
  if (config === null) {
    return null;
  }

  const supabase = createSupabase(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  });

  return createSupabaseAuthSessionClient(supabase, {
    oauth: {
      redirectTo: resolveWebOAuthRedirectTo(origin),
    },
  });
}
