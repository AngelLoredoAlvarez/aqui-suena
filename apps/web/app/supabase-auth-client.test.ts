import type {
  SupabaseAuthLike,
  SupabaseSessionLike,
} from "@aqui-suena/ui/auth/supabase-auth-client";
import {
  createWebAuthSessionClient,
  resolveSupabaseAuthConfig,
  resolveWebOAuthRedirectTo,
  type WebSupabaseClientFactory,
} from "@aqui-suena/web/app/supabase-auth-client";
import { describe, expect, it, vi } from "vitest";

const SESSION: SupabaseSessionLike = {
  access_token: "access-token",
  user: { id: "user-1", email: "hola@example.com" },
};

function makeSupabase() {
  return {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signInWithPassword: vi.fn(async () => ({ error: null })),
      signInWithOAuth: vi.fn(async () => ({
        data: { url: "https://example.supabase.co/auth/v1/authorize?provider=google" },
        error: null,
      })),
      exchangeCodeForSession: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
      verifyOtp: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      resend: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ error: null })),
      updateUser: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
  } as unknown as SupabaseAuthLike & {
    auth: {
      signInWithOAuth: ReturnType<typeof vi.fn>;
    };
  };
}

describe("resolveSupabaseAuthConfig", () => {
  it("returns null when either value is missing or blank", () => {
    expect(resolveSupabaseAuthConfig({})).toBeNull();
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "   ",
      }),
    ).toBeNull();
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toBeNull();
  });

  it("trims the configured url and anon key", () => {
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: " https://example.supabase.co ",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: " anon-key ",
      }),
    ).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
  });
});

describe("resolveWebOAuthRedirectTo", () => {
  it("builds the callback URL from the web origin", () => {
    expect(resolveWebOAuthRedirectTo("https://aqui-suena-staging.17labs.workers.dev")).toBe(
      "https://aqui-suena-staging.17labs.workers.dev/auth/callback",
    );
    expect(resolveWebOAuthRedirectTo(" http://localhost:3000/ ")).toBe(
      "http://localhost:3000/auth/callback",
    );
    expect(resolveWebOAuthRedirectTo("")).toBe("/auth/callback");
  });
});

describe("createWebAuthSessionClient", () => {
  it("returns null without configuration and does not create a client", () => {
    const createSupabase = vi.fn<WebSupabaseClientFactory>();

    expect(
      createWebAuthSessionClient({
        config: null,
        origin: "https://example.com",
        createSupabase,
      }),
    ).toBeNull();
    expect(createSupabase).not.toHaveBeenCalled();
  });

  it("creates a PKCE browser Supabase client and starts OAuth with the callback URL", async () => {
    const supabase = makeSupabase();
    const createSupabase = vi.fn<WebSupabaseClientFactory>(() => supabase);

    const client = createWebAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      origin: "https://example.com",
      createSupabase,
    });

    expect(createSupabase).toHaveBeenCalledWith("https://example.supabase.co", "anon-key", {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    });
    expect(client).not.toBeNull();

    await expect(client?.signInWithOAuth("google")).resolves.toBeNull();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://example.com/auth/callback" },
    });
  });
});
