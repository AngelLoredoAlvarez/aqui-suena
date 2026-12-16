import {
  authSessionSnapshotFromSupabase,
  authSignInErrorFromSupabase,
  createSupabaseAuthSessionClient,
  resolveSupabaseAuthConfig,
  type SupabaseAuthLike,
  type SupabaseSessionLike,
} from "@aqui-suena/web/app/supabase-auth-client";
import { afterEach, describe, expect, it, vi } from "vitest";

const SESSION: SupabaseSessionLike = {
  access_token: "access-token",
  user: { id: "user-1", email: "hola@example.com" },
};

function makeSupabase(
  overrides: {
    getSession?: () => Promise<{ data: { session: SupabaseSessionLike }; error?: unknown }>;
    onAuthStateChange?: (callback: (event: string, session: SupabaseSessionLike) => void) => {
      data: { subscription: { unsubscribe: () => void } };
    };
    signInWithPassword?: (credentials: {
      email: string;
      password: string;
    }) => Promise<{ error?: unknown }>;
    signOut?: () => Promise<{ error?: unknown }>;
  } = {},
): SupabaseAuthLike & {
  auth: {
    getSession: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
    signInWithPassword: ReturnType<typeof vi.fn>;
    signOut: ReturnType<typeof vi.fn>;
  };
} {
  return {
    auth: {
      getSession: vi.fn(
        overrides.getSession ?? (async () => ({ data: { session: SESSION }, error: null })),
      ),
      onAuthStateChange: vi.fn(
        overrides.onAuthStateChange ??
          (() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      ),
      signInWithPassword: vi.fn(overrides.signInWithPassword ?? (async () => ({ error: null }))),
      signOut: vi.fn(overrides.signOut ?? (async () => ({ error: null }))),
    },
  } as unknown as SupabaseAuthLike & {
    auth: {
      getSession: ReturnType<typeof vi.fn>;
      onAuthStateChange: ReturnType<typeof vi.fn>;
      signInWithPassword: ReturnType<typeof vi.fn>;
      signOut: ReturnType<typeof vi.fn>;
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

describe("authSessionSnapshotFromSupabase", () => {
  it("maps a valid session to an authenticated snapshot", () => {
    expect(authSessionSnapshotFromSupabase(SESSION)).toEqual({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: "hola@example.com" },
    });
  });

  it("normalizes a missing email to null", () => {
    expect(
      authSessionSnapshotFromSupabase({
        access_token: "access-token",
        user: { id: "user-1" },
      }),
    ).toEqual({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: null },
    });
  });

  it.each([
    null,
    undefined,
    { access_token: "", user: { id: "user-1", email: "hola@example.com" } },
    { access_token: "access-token", user: { id: "", email: "hola@example.com" } },
    { access_token: "access-token", user: null },
  ])("returns unauthenticated for %j", (session) => {
    expect(authSessionSnapshotFromSupabase(session)).toEqual({
      status: "unauthenticated",
      accessToken: null,
      user: null,
    });
  });
});

describe("authSignInErrorFromSupabase", () => {
  it.each([
    { status: 429 },
    { code: "over_request_rate_limit" },
    { code: "too_many_attempts" },
    { message: "Too many requests, please try again later" },
    { message: "Rate limit exceeded" },
  ])("maps %j to too-many-attempts", (error) => {
    expect(authSignInErrorFromSupabase(error)).toBe("too-many-attempts");
  });

  it.each([
    null,
    "unexpected",
    { status: 400, code: "invalid_credentials", message: "Invalid login credentials" },
    { status: 400, code: "email_not_confirmed", message: "Email not confirmed" },
    { status: 500, message: "Internal error" },
  ])("maps %j to invalid-credentials", (error) => {
    expect(authSignInErrorFromSupabase(error)).toBe("invalid-credentials");
  });
});

describe("createSupabaseAuthSessionClient", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("reads the current session and treats a lookup error as unauthenticated", async () => {
    const client = createSupabaseAuthSessionClient(makeSupabase());

    await expect(client.getSession()).resolves.toEqual({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: "hola@example.com" },
    });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        getSession: async () => ({ data: { session: null }, error: new Error("lookup failed") }),
      }),
    );

    await expect(failing.getSession()).resolves.toEqual({
      status: "unauthenticated",
      accessToken: null,
      user: null,
    });
  });

  it("forwards auth state changes and unsubscribes", () => {
    const holder: { callback?: (event: string, session: SupabaseSessionLike) => void } = {};

    const unsubscribe = vi.fn();

    const supabase = makeSupabase({
      onAuthStateChange: (listener) => {
        holder.callback = listener;
        return { data: { subscription: { unsubscribe } } };
      },
    });

    const client = createSupabaseAuthSessionClient(supabase);

    const listener = vi.fn();

    const stop = client.onAuthStateChange(listener);
    holder.callback?.("SIGNED_IN", SESSION);
    stop();

    expect(listener).toHaveBeenCalledWith({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: "hola@example.com" },
    });
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it("signs in with email and password and maps failures", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(
      client.signInWithPassword({ email: "hola@example.com", password: "secret123" }),
    ).resolves.toBeNull();
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
    });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        signInWithPassword: async () => ({ error: { status: 429 } }),
      }),
    );

    await expect(
      failing.signInWithPassword({ email: "hola@example.com", password: "secret123" }),
    ).resolves.toBe("too-many-attempts");
  });

  it("signs out", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await client.signOut();

    expect(supabase.auth.signOut).toHaveBeenCalledOnce();
  });
});
