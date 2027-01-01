import {
  createMobileAuthSessionClient,
  type MobileAuthBrowser,
  type MobileAuthStorage,
  type MobileSupabaseClientFactory,
  mobileOAuthRedirectUri,
  resolveMobileSupabaseAuthConfig,
} from "@aqui-suena/mobile/lib/supabase-auth-client";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { beforeEach, describe, expect, it, vi } from "vitest";

const constants = vi.hoisted(() => ({
  current: {
    appOwnership: null as string | null,
    expoGoConfig: null as { debuggerHost?: string } | null,
    expoConfig: null as { hostUri?: string } | null,
    executionEnvironment: "bare",
  },
}));

vi.mock("expo-constants", () => ({
  default: constants.current,
  ExecutionEnvironment: {
    Bare: "bare",
    Standalone: "standalone",
    StoreClient: "storeClient",
  },
}));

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
      signInWithOAuth: vi.fn(async () => ({
        data: { url: "https://example.supabase.co/auth/v1/authorize?provider=google" },
        error: null,
      })),
      exchangeCodeForSession: vi.fn(
        async (): Promise<{
          data?: { session?: typeof SESSION | null } | null;
          error?: unknown;
        }> => ({
          data: { session: SESSION },
          error: null,
        }),
      ),
      signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
      verifyOtp: vi.fn(async () => ({ data: { session: SESSION }, error: null })),
      resend: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ error: null })),
      updateUser: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
  };
}

function makeBrowser(
  result: Awaited<ReturnType<MobileAuthBrowser["openAuthSessionAsync"]>> = {
    type: "cancel",
  },
) {
  return {
    openAuthSessionAsync: vi.fn(async () => result),
  } satisfies MobileAuthBrowser;
}

beforeEach(() => {
  constants.current.appOwnership = null;
  constants.current.expoGoConfig = null;
  constants.current.expoConfig = { hostUri: "127.0.0.1:8081" };
  constants.current.executionEnvironment = "bare";
  vi.mocked(makeRedirectUri).mockClear();
});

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

  it("builds the default Supabase client when no factory is injected", () => {
    const storage = makeStorage();

    const client = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
    });

    expect(client).not.toBeNull();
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
        flowType: "pkce",
      },
    });
    expect(client).not.toBeNull();
    await expect(client?.getSession()).resolves.toEqual({
      status: "authenticated",
      accessToken: "access-token",
      user: { id: "user-1", email: "hola@example.com" },
    });
  });

  it("resolves the mobile OAuth redirect from the app scheme and callback path", () => {
    expect(mobileOAuthRedirectUri()).toBe("aqui-suena://auth/callback");
    expect(makeRedirectUri).toHaveBeenCalledWith({
      scheme: "aqui-suena",
      path: "auth/callback",
    });
  });

  it("uses the Expo Go exp redirect and dev server host when appOwnership is expo", () => {
    constants.current.appOwnership = "expo";

    expect(mobileOAuthRedirectUri()).toBe("exp://127.0.0.1:8081/--/auth/callback");
    expect(makeRedirectUri).not.toHaveBeenCalled();
  });

  it("detects Expo Go from expoGoConfig and uses its debugger host", () => {
    constants.current.expoGoConfig = { debuggerHost: "192.168.0.21:8081" };
    constants.current.expoConfig = null;

    expect(mobileOAuthRedirectUri()).toBe("exp://192.168.0.21:8081/--/auth/callback");
  });

  it("detects Expo Go from the store client execution environment", () => {
    constants.current.executionEnvironment = "storeClient";
    constants.current.expoConfig = { hostUri: "10.0.2.2:8081" };

    expect(mobileOAuthRedirectUri()).toBe("exp://10.0.2.2:8081/--/auth/callback");
  });

  it("falls back to the exp scheme when Expo Go has no host URI", () => {
    constants.current.appOwnership = "expo";
    constants.current.expoConfig = null;
    vi.mocked(makeRedirectUri).mockReturnValueOnce("exp://fallback/--/auth/callback");

    expect(mobileOAuthRedirectUri()).toBe("exp://fallback/--/auth/callback");
    expect(makeRedirectUri).toHaveBeenCalledWith({
      scheme: "exp",
      path: "auth/callback",
    });
  });

  it("runs the OAuth browser flow, exchanges the callback code and returns the session", async () => {
    const supabase = makeSupabase();

    const storage = makeStorage();

    const browser = makeBrowser({
      type: "success",
      url: "aqui-suena://auth/callback?code=code-1",
    });

    const createSupabase = vi.fn<
      (url: string, anonKey: string, options: Parameters<MobileSupabaseClientFactory>[2]) => unknown
    >(() => supabase);

    const client = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: createSupabase as unknown as MobileSupabaseClientFactory,
      browser,
    });

    await expect(client?.signInWithOAuth("google")).resolves.toBeNull();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: "aqui-suena://auth/callback",
        skipBrowserRedirect: true,
      },
    });
    expect(browser.openAuthSessionAsync).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/authorize?provider=google",
      "aqui-suena://auth/callback",
    );
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("code-1");
  });

  it("maps OAuth cancellation and callback errors", async () => {
    const supabase = makeSupabase();
    const storage = makeStorage();

    const cancelled = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: (() => supabase) as unknown as MobileSupabaseClientFactory,
      browser: makeBrowser({ type: "cancel" }),
    });

    await expect(cancelled?.signInWithOAuth("google")).resolves.toBe("cancelled");
    expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();

    const denied = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: (() => supabase) as unknown as MobileSupabaseClientFactory,
      browser: makeBrowser({
        type: "success",
        url: "aqui-suena://auth/callback?error=access_denied",
      }),
    });

    await expect(denied?.signInWithOAuth("facebook")).resolves.toBe("cancelled");

    const failed = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: (() => supabase) as unknown as MobileSupabaseClientFactory,
      browser: makeBrowser({
        type: "success",
        url: "aqui-suena://auth/callback?error=server_error",
      }),
    });

    await expect(failed?.signInWithOAuth("google")).resolves.toBe("unknown");
  });

  it("uses the Expo browser opener and app-scheme redirect by default", async () => {
    const supabase = makeSupabase();

    const storage = makeStorage();

    const createSupabase = vi.fn<
      (url: string, anonKey: string, options: Parameters<MobileSupabaseClientFactory>[2]) => unknown
    >(() => supabase);

    vi.mocked(WebBrowser.openAuthSessionAsync).mockClear();

    const client = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: createSupabase as unknown as MobileSupabaseClientFactory,
    });

    await expect(client?.signInWithOAuth("google")).resolves.toBe("cancelled");
    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/authorize?provider=google",
      "aqui-suena://auth/callback",
    );
  });

  it("maps OAuth exchange failures to typed errors", async () => {
    const supabase = makeSupabase();
    supabase.auth.exchangeCodeForSession.mockResolvedValueOnce({
      data: { session: null },
      error: { status: 429 },
    });

    const storage = makeStorage();

    const client = createMobileAuthSessionClient({
      config: { url: "https://example.supabase.co", anonKey: "anon-key" },
      storage,
      createSupabase: (() => supabase) as unknown as MobileSupabaseClientFactory,
      browser: makeBrowser({
        type: "success",
        url: "aqui-suena://auth/callback?code=code-1",
      }),
    });

    await expect(client?.signInWithOAuth("facebook")).resolves.toBe("too-many-attempts");
  });
});
