import "react-native-url-polyfill/auto";

import {
  createSupabaseAuthSessionClient,
  type SupabaseAuthLike,
} from "@aqui-suena/ui/auth/supabase-auth-client";
import type { AuthSessionClient } from "@aqui-suena/ui/auth/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

export type MobileSupabaseAuthConfig = {
  readonly url: string;
  readonly anonKey: string;
};

export type MobileAuthStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export type MobileSupabaseClientOptions = {
  readonly auth: {
    readonly storage: MobileAuthStorage;
    readonly persistSession: boolean;
    readonly autoRefreshToken: boolean;
    readonly detectSessionInUrl: boolean;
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

export function createMobileAuthSessionClient({
  config = resolveMobileSupabaseAuthConfig(),
  storage = AsyncStorage,
  createSupabase = defaultCreateSupabase,
}: {
  config?: MobileSupabaseAuthConfig | null;
  storage?: MobileAuthStorage;
  createSupabase?: MobileSupabaseClientFactory;
} = {}): AuthSessionClient | null {
  if (config === null) {
    return null;
  }

  const supabase = createSupabase(config.url, config.anonKey, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return createSupabaseAuthSessionClient(supabase);
}
