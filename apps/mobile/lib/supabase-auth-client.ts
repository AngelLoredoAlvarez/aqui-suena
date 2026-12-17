import "react-native-url-polyfill/auto";

import { authRoutes } from "@aqui-suena/ui/auth/routes";
import {
  createSupabaseAuthSessionClient,
  type SupabaseAuthLike,
  type SupabaseOAuthSessionResult,
} from "@aqui-suena/ui/auth/supabase-auth-client";
import type { AuthSessionClient } from "@aqui-suena/ui/auth/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { makeRedirectUri } from "expo-auth-session";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as WebBrowser from "expo-web-browser";

export type MobileSupabaseAuthConfig = {
  readonly url: string;
  readonly anonKey: string;
};

export type MobileAuthStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export type MobileAuthBrowser = {
  openAuthSessionAsync(authUrl: string, redirectTo: string): Promise<SupabaseOAuthSessionResult>;
};

export type MobileSupabaseClientOptions = {
  readonly auth: {
    readonly storage: MobileAuthStorage;
    readonly persistSession: boolean;
    readonly autoRefreshToken: boolean;
    readonly detectSessionInUrl: boolean;
    readonly flowType: "pkce";
  };
};

export type MobileSupabaseClientFactory = (
  url: string,
  anonKey: string,
  options: MobileSupabaseClientOptions,
) => SupabaseAuthLike;

function mobileSupabaseEnv(): Record<string, string | undefined> {
  return {
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function resolveMobileSupabaseAuthConfig(
  env: Record<string, string | undefined> = mobileSupabaseEnv(),
): MobileSupabaseAuthConfig | null {
  const url = env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (url.length === 0 || anonKey.length === 0) {
    return null;
  }

  return { url, anonKey };
}

const defaultCreateSupabase: MobileSupabaseClientFactory = (url, anonKey, options) =>
  createClient(url, anonKey, options);

const defaultOAuthBrowser: MobileAuthBrowser = {
  openAuthSessionAsync: (authUrl, redirectTo) =>
    WebBrowser.openAuthSessionAsync(authUrl, redirectTo),
};

function isExpoGoRuntime(): boolean {
  return (
    Constants.appOwnership === "expo" ||
    (Constants.expoGoConfig !== null && Constants.expoGoConfig !== undefined) ||
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  );
}

function expoGoHostUri(): string | null {
  return Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost ?? null;
}

export function mobileOAuthRedirectUri(): string {
  const path = authRoutes.oauthCallback.replace(/^\/+/, "");

  if (isExpoGoRuntime()) {
    const host = expoGoHostUri()?.trim();

    return host ? `exp://${host}/--/${path}` : makeRedirectUri({ scheme: "exp", path });
  }

  return makeRedirectUri({ scheme: "aqui-suena", path });
}

export function createMobileAuthSessionClient({
  config = resolveMobileSupabaseAuthConfig(),
  storage = AsyncStorage,
  createSupabase = defaultCreateSupabase,
  browser = defaultOAuthBrowser,
  redirectUri,
}: {
  config?: MobileSupabaseAuthConfig | null;
  storage?: MobileAuthStorage;
  createSupabase?: MobileSupabaseClientFactory;
  browser?: MobileAuthBrowser;
  redirectUri?: string;
} = {}): AuthSessionClient | null {
  if (config === null) {
    return null;
  }

  const redirectTo = redirectUri ?? mobileOAuthRedirectUri();

  const supabase = createSupabase(config.url, config.anonKey, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  });

  return createSupabaseAuthSessionClient(supabase, {
    oauth: {
      redirectTo,
      openAuthSessionAsync: (authUrl, target) => browser.openAuthSessionAsync(authUrl, target),
    },
  });
}
