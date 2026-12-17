import {
  createMobileAuthSessionClient,
  type MobileAuthStorage,
  type MobileSupabaseClientFactory,
  resolveMobileSupabaseAuthConfig,
} from "@aqui-suena/mobile/lib/supabase-auth-client";
import { describe, expect, it, vi } from "vitest";

const SESSION = {
  access_token: "access-token",
  user: { id: "user-1", email: "hola@example.com" },
};

function makeStorage(): MobileAuthStorage {
  return {
    getItem: vi.fn(async () => null),
    setItem: vi.fn(async () => {}),
    removeItem: vi.fn(async () => {}),
  };
}

function makeSupabase() {
  return {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signInWithPassword: vi.fn(async () => ({ error: null })),
      signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
      verifyOtp: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      resend: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ error: null })),
      updateUser: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
  };
}

describe("resolveMobileSupabaseAuthConfig", () => {
  it("returns null when either value is missing or blank", () => {
    expect(resolveMobileSupabaseAuthConfig({})).toBeNull();
    expect(
      resolveMobileSupabaseAuthConfig({
        EXPO_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        EXPO_PUBLIC_SUPABASE_ANON_KEY: "   ",
      }),
    ).toBeNull();
    expect(
      resolveMobileSupabaseAuthConfig({
        EXPO_PUBLIC_SUPABASE_URL: "",
        EXPO_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toBeNull();
  });

  it("trims the configured url and anon key", () => {
    expect(
      resolveMobileSupabaseAuthConfig({
        EXPO_PUBLIC_SUPABASE_URL: " https://example.supabase.co ",
        EXPO_PUBLIC_SUPABASE_ANON_KEY: " anon-key ",
      }),
    ).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
  });
});

describe("createMobileAuthSessionClient", () => {
  it("returns null without configuration and does not create a client", () => {
    const createSupabase = vi.fn<MobileSupabaseClientFactory>();

    expect(createMobileAuthSessionClient({ config: null, createSupabase })).toBeNull();
    expect(createSupabase).not.toHaveBeenCalled();
  });

  it("creates a persisted Supabase client with AsyncStorage-compatible storage", async () => {
    const supabase = makeSupabase();
    const storage = makeStorage();

    const createSupabase = vi.fn<
      (url: string, anonKey: string, options: Parameters<MobileSupabaseClientFactory>[2]) => unknown
    >(() => supabase);

    const client = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: createSupabase as unknown as MobileSupabaseClientFactory,
    });

    expect(createSupabase).toHaveBeenCalledWith("https://example.supabase.co", "anon-key", {
      auth: {
        storage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
    expect(client).not.toBeNull();
    await expect(client?.getSession()).resolves.toEqual({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: "hola@example.com" },
    });
  });
});
