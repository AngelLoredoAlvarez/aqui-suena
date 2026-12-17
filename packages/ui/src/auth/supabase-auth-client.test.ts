import {
  authOAuthErrorFromSupabase,
  authPasswordResetRequestErrorFromSupabase,
  authResendErrorFromSupabase,
  authSessionSnapshotFromSupabase,
  authSignInErrorFromSupabase,
  authSignUpErrorFromSupabase,
  authUpdatePasswordErrorFromSupabase,
  authVerifyOtpErrorFromSupabase,
  createSupabaseAuthSessionClient,
  type SupabaseAuthLike,
  type SupabaseSessionLike,
  supabaseOAuthCallbackFromUrl,
} from "@aqui-suena/ui/auth/supabase-auth-client";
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
    signInWithOAuth?: (credentials: {
      provider: string;
      options?: { readonly redirectTo?: string; readonly skipBrowserRedirect?: boolean };
    }) => Promise<{
      readonly data?: { readonly url?: string | null } | null;
      readonly error?: unknown;
    }>;
    exchangeCodeForSession?: (authCode: string) => Promise<{
      readonly data?: { readonly session?: SupabaseSessionLike } | null;
      readonly error?: unknown;
    }>;
    signUp?: (credentials: {
      email: string;
      password: string;
      options?: { readonly data?: Record<string, unknown> };
    }) => Promise<{ data: { session: SupabaseSessionLike }; error?: unknown }>;
    verifyOtp?: (credentials: {
      email: string;
      token: string;
      type: string;
    }) => Promise<{ data: { session: SupabaseSessionLike }; error?: unknown }>;
    resend?: (credentials: { email: string; type: string }) => Promise<{ error?: unknown }>;
    resetPasswordForEmail?: (email: string) => Promise<{ error?: unknown }>;
    updateUser?: (attributes: { password: string }) => Promise<{ error?: unknown }>;
    signOut?: () => Promise<{ error?: unknown }>;
  } = {},
): SupabaseAuthLike & {
  auth: {
    getSession: ReturnType<typeof vi.fn>;
    onAuthStateChange: ReturnType<typeof vi.fn>;
    signInWithPassword: ReturnType<typeof vi.fn>;
    signInWithOAuth: ReturnType<typeof vi.fn>;
    exchangeCodeForSession: ReturnType<typeof vi.fn>;
    signUp: ReturnType<typeof vi.fn>;
    verifyOtp: ReturnType<typeof vi.fn>;
    resend: ReturnType<typeof vi.fn>;
    resetPasswordForEmail: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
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
      signInWithOAuth: vi.fn(
        overrides.signInWithOAuth ??
          (async () => ({
            data: { url: "https://example.supabase.co/auth/v1/authorize?provider=google" },
            error: null,
          })),
      ),
      exchangeCodeForSession: vi.fn(
        overrides.exchangeCodeForSession ??
          (async () => ({ data: { session: SESSION }, error: null })),
      ),
      signUp: vi.fn(overrides.signUp ?? (async () => ({ data: { session: null }, error: null }))),
      verifyOtp: vi.fn(
        overrides.verifyOtp ?? (async () => ({ data: { session: SESSION }, error: null })),
      ),
      resend: vi.fn(overrides.resend ?? (async () => ({ error: null }))),
      resetPasswordForEmail: vi.fn(
        overrides.resetPasswordForEmail ?? (async () => ({ error: null })),
      ),
      updateUser: vi.fn(overrides.updateUser ?? (async () => ({ error: null }))),
      signOut: vi.fn(overrides.signOut ?? (async () => ({ error: null }))),
    },
  } as unknown as SupabaseAuthLike & {
    auth: {
      getSession: ReturnType<typeof vi.fn>;
      onAuthStateChange: ReturnType<typeof vi.fn>;
      signInWithPassword: ReturnType<typeof vi.fn>;
      signInWithOAuth: ReturnType<typeof vi.fn>;
      exchangeCodeForSession: ReturnType<typeof vi.fn>;
      signUp: ReturnType<typeof vi.fn>;
      verifyOtp: ReturnType<typeof vi.fn>;
      resend: ReturnType<typeof vi.fn>;
      resetPasswordForEmail: ReturnType<typeof vi.fn>;
      updateUser: ReturnType<typeof vi.fn>;
      signOut: ReturnType<typeof vi.fn>;
    };
  };
}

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

describe("authSignUpErrorFromSupabase", () => {
  it.each([
    { status: 429 },
    { code: "over_email_send_rate_limit" },
    { code: "over_request_rate_limit" },
    { message: "Too many requests, please try again later" },
  ])("maps %j to too-many-attempts", (error) => {
    expect(authSignUpErrorFromSupabase(error)).toBe("too-many-attempts");
  });

  it.each([
    { status: 422, code: "user_already_exists" },
    { code: "email_exists" },
    { message: "User already registered" },
  ])("maps %j to email-in-use", (error) => {
    expect(authSignUpErrorFromSupabase(error)).toBe("email-in-use");
  });

  it.each([
    { status: 422, code: "weak_password" },
    { message: "Password is known to be weak and easy to guess" },
    { message: "Password should be at least 6 characters" },
  ])("maps %j to weak-password", (error) => {
    expect(authSignUpErrorFromSupabase(error)).toBe("weak-password");
  });

  it.each([
    { status: 400, code: "email_address_invalid" },
    { status: 400, message: "Unable to validate email address: invalid format" },
  ])("maps %j to invalid-email", (error) => {
    expect(authSignUpErrorFromSupabase(error)).toBe("invalid-email");
  });

  it.each([null, "unexpected", { status: 500, message: "Internal error" }])(
    "maps %j to unknown",
    (error) => {
      expect(authSignUpErrorFromSupabase(error)).toBe("unknown");
    },
  );
});

describe("authVerifyOtpErrorFromSupabase", () => {
  it.each([{ status: 403, code: "otp_expired" }, { message: "Token has expired" }])(
    "maps %j to expired",
    (error) => {
      expect(authVerifyOtpErrorFromSupabase(error)).toBe("expired");
    },
  );

  it.each([
    null,
    "unexpected",
    { status: 403, code: "invalid_otp", message: "Invalid OTP" },
    { status: 403, message: "Token has expired or is invalid" },
  ])("maps %j to invalid-code", (error) => {
    expect(authVerifyOtpErrorFromSupabase(error)).toBe("invalid-code");
  });
});

describe("authResendErrorFromSupabase", () => {
  it.each([
    { status: 429 },
    { code: "over_email_send_rate_limit" },
    { message: "Too many requests" },
  ])("maps %j to too-many-attempts", (error) => {
    expect(authResendErrorFromSupabase(error)).toBe("too-many-attempts");
  });

  it.each([null, "unexpected", { status: 500, message: "Internal error" }])(
    "maps %j to unknown",
    (error) => {
      expect(authResendErrorFromSupabase(error)).toBe("unknown");
    },
  );
});

describe("authPasswordResetRequestErrorFromSupabase", () => {
  it.each([
    { status: 429 },
    { code: "over_email_send_rate_limit" },
    { message: "Too many requests" },
  ])("maps %j to too-many-attempts", (error) => {
    expect(authPasswordResetRequestErrorFromSupabase(error)).toBe("too-many-attempts");
  });

  it.each([
    { status: 400, code: "email_address_invalid" },
    { status: 400, message: "Unable to validate email address: invalid format" },
  ])("maps %j to invalid-email", (error) => {
    expect(authPasswordResetRequestErrorFromSupabase(error)).toBe("invalid-email");
  });

  it.each([null, "unexpected", { status: 500, message: "Internal error" }])(
    "maps %j to unknown",
    (error) => {
      expect(authPasswordResetRequestErrorFromSupabase(error)).toBe("unknown");
    },
  );
});

describe("authOAuthErrorFromSupabase", () => {
  it.each([
    { status: 429 },
    { code: "over_request_rate_limit" },
    { code: "too_many_attempts" },
    { message: "Too many requests, please try again later" },
  ])("maps %j to too-many-attempts", (error) => {
    expect(authOAuthErrorFromSupabase(error)).toBe("too-many-attempts");
  });

  it.each([
    null,
    "unexpected",
    { status: 400, code: "provider_not_enabled", message: "Unsupported provider" },
    { status: 500, message: "Internal error" },
  ])("maps %j to unknown", (error) => {
    expect(authOAuthErrorFromSupabase(error)).toBe("unknown");
  });
});

describe("supabaseOAuthCallbackFromUrl", () => {
  it("extracts the PKCE code from query parameters", () => {
    expect(supabaseOAuthCallbackFromUrl("aqui-suena://auth/callback?code=abc123")).toEqual({
      code: "abc123",
      error: null,
    });
    expect(
      supabaseOAuthCallbackFromUrl("https://example.com/auth/callback?code=%20abc%20"),
    ).toEqual({
      code: "abc",
      error: null,
    });
  });

  it("maps access denial to cancelled and other callback errors to unknown", () => {
    expect(
      supabaseOAuthCallbackFromUrl(
        "aqui-suena://auth/callback?error=access_denied&error_description=User%20denied",
      ),
    ).toEqual({ code: null, error: "cancelled" });
    expect(supabaseOAuthCallbackFromUrl("aqui-suena://auth/callback#error=access_denied")).toEqual({
      code: null,
      error: "cancelled",
    });
    expect(supabaseOAuthCallbackFromUrl("aqui-suena://auth/callback?error=server_error")).toEqual({
      code: null,
      error: "unknown",
    });
    expect(
      supabaseOAuthCallbackFromUrl("aqui-suena://auth/callback?error_code=otp_expired"),
    ).toEqual({
      code: null,
      error: "unknown",
    });
  });

  it("returns empty values when the callback has no auth parameters", () => {
    expect(supabaseOAuthCallbackFromUrl("aqui-suena://auth/callback")).toEqual({
      code: null,
      error: null,
    });
    expect(supabaseOAuthCallbackFromUrl("not a url")).toEqual({
      code: null,
      error: null,
    });
  });
});

describe("authUpdatePasswordErrorFromSupabase", () => {
  it.each([
    { status: 422, code: "weak_password" },
    { message: "Password is known to be weak and easy to guess" },
    { message: "Password should be at least 6 characters" },
  ])("maps %j to weak-password", (error) => {
    expect(authUpdatePasswordErrorFromSupabase(error)).toBe("weak-password");
  });

  it.each([null, "unexpected", { status: 500, message: "Internal error" }])(
    "maps %j to unknown",
    (error) => {
      expect(authUpdatePasswordErrorFromSupabase(error)).toBe("unknown");
    },
  );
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

  it("signs up with email and password and reports whether verification is required", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(
      client.signUp({ email: "hola@example.com", password: "secret123" }),
    ).resolves.toEqual({ status: "verification-required" });
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
    });

    const withSession = createSupabaseAuthSessionClient(
      makeSupabase({
        signUp: async () => ({ data: { session: SESSION }, error: null }),
      }),
    );

    await expect(
      withSession.signUp({ email: "hola@example.com", password: "secret123" }),
    ).resolves.toEqual({
      status: "authenticated",
      session: {
        status: "authenticated",
        accessToken: "access-token",
        user: { id: "user-1", email: "hola@example.com" },
      },
    });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        signUp: async () => ({
          data: { session: null },
          error: { code: "user_already_exists" },
        }),
      }),
    );

    await expect(
      failing.signUp({ email: "hola@example.com", password: "secret123" }),
    ).resolves.toEqual({ status: "error", error: "email-in-use" });
  });

  it("passes the signup locale in user metadata when provided", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(
      client.signUp({ email: "hola@example.com", password: "secret123", locale: "en" }),
    ).resolves.toEqual({ status: "verification-required" });
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: "hola@example.com",
      password: "secret123",
      options: { data: { locale: "en" } },
    });
  });

  it("verifies an email OTP and returns the session", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(client.verifyOtp({ email: "hola@example.com", token: "123456" })).resolves.toEqual(
      {
        status: "verified",
        session: {
          status: "authenticated",
          accessToken: "access-token",
          user: { id: "user-1", email: "hola@example.com" },
        },
      },
    );
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
      type: "email",
    });

    const expired = createSupabaseAuthSessionClient(
      makeSupabase({
        verifyOtp: async () => ({
          data: { session: null },
          error: { code: "otp_expired" },
        }),
      }),
    );

    await expect(
      expired.verifyOtp({ email: "hola@example.com", token: "123456" }),
    ).resolves.toEqual({ status: "error", error: "expired" });

    const missingSession = createSupabaseAuthSessionClient(
      makeSupabase({
        verifyOtp: async () => ({ data: { session: null }, error: null }),
      }),
    );

    await expect(
      missingSession.verifyOtp({ email: "hola@example.com", token: "123456" }),
    ).resolves.toEqual({ status: "error", error: "invalid-code" });
  });

  it("resends the signup confirmation code and maps failures", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(client.resend("hola@example.com")).resolves.toBeNull();
    expect(supabase.auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "hola@example.com",
    });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        resend: async () => ({ error: { status: 429 } }),
      }),
    );

    await expect(failing.resend("hola@example.com")).resolves.toBe("too-many-attempts");
  });

  it("requests a password recovery email and maps failures", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(client.requestPasswordReset("hola@example.com")).resolves.toBeNull();
    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith("hola@example.com");

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        resetPasswordForEmail: async () => ({ error: { status: 429 } }),
      }),
    );

    await expect(failing.requestPasswordReset("hola@example.com")).resolves.toBe(
      "too-many-attempts",
    );
  });

  it("verifies a recovery OTP with type recovery and returns the session", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(
      client.verifyRecoveryOtp({ email: "hola@example.com", token: "123456" }),
    ).resolves.toEqual({
      status: "verified",
      session: {
        status: "authenticated",
        accessToken: "access-token",
        user: { id: "user-1", email: "hola@example.com" },
      },
    });
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
      email: "hola@example.com",
      token: "123456",
      type: "recovery",
    });

    const expired = createSupabaseAuthSessionClient(
      makeSupabase({
        verifyOtp: async () => ({
          data: { session: null },
          error: { code: "otp_expired" },
        }),
      }),
    );

    await expect(
      expired.verifyRecoveryOtp({ email: "hola@example.com", token: "123456" }),
    ).resolves.toEqual({ status: "error", error: "expired" });

    const missingSession = createSupabaseAuthSessionClient(
      makeSupabase({
        verifyOtp: async () => ({ data: { session: null }, error: null }),
      }),
    );

    await expect(
      missingSession.verifyRecoveryOtp({ email: "hola@example.com", token: "123456" }),
    ).resolves.toEqual({ status: "error", error: "invalid-code" });
  });

  it("updates the password and maps failures", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await expect(client.updatePassword("secret123")).resolves.toBeNull();
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({ password: "secret123" });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        updateUser: async () => ({ error: { code: "weak_password" } }),
      }),
    );

    await expect(failing.updatePassword("short")).resolves.toBe("weak-password");
  });

  it("starts a redirect OAuth sign-in with redirectTo and maps failures", async () => {
    const supabase = makeSupabase();

    const client = createSupabaseAuthSessionClient(supabase, {
      oauth: { redirectTo: "https://example.com/auth/callback" },
    });

    await expect(client.signInWithOAuth("google")).resolves.toBeNull();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://example.com/auth/callback" },
    });

    const failing = createSupabaseAuthSessionClient(
      makeSupabase({
        signInWithOAuth: async () => ({ data: { url: null }, error: { status: 429 } }),
      }),
      { oauth: { redirectTo: "https://example.com/auth/callback" } },
    );

    await expect(failing.signInWithOAuth("facebook")).resolves.toBe("too-many-attempts");

    const missingUrl = createSupabaseAuthSessionClient(
      makeSupabase({
        signInWithOAuth: async () => ({ data: { url: "  " }, error: null }),
      }),
      { oauth: { redirectTo: "https://example.com/auth/callback" } },
    );

    await expect(missingUrl.signInWithOAuth("google")).resolves.toBe("unknown");
  });

  it("runs the native OAuth browser flow and exchanges the returned PKCE code", async () => {
    const openAuthSessionAsync = vi.fn().mockResolvedValue({
      type: "success",
      url: "aqui-suena://auth/callback?code=pkce-code",
    });

    const supabase = makeSupabase();

    const client = createSupabaseAuthSessionClient(supabase, {
      oauth: {
        redirectTo: "aqui-suena://auth/callback",
        openAuthSessionAsync,
      },
    });

    await expect(client.signInWithOAuth("google")).resolves.toBeNull();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: "aqui-suena://auth/callback",
        skipBrowserRedirect: true,
      },
    });
    expect(openAuthSessionAsync).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/authorize?provider=google",
      "aqui-suena://auth/callback",
    );
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("pkce-code");
  });

  it.each([
    [{ type: "cancel" }, "cancelled"],
    [{ type: "dismiss" }, "cancelled"],
    [{ type: "success", url: "aqui-suena://auth/callback?error=access_denied" }, "cancelled"],
    [{ type: "success", url: "aqui-suena://auth/callback?error=server_error" }, "unknown"],
    [{ type: "success", url: "aqui-suena://auth/callback" }, "unknown"],
    [{ type: "success", url: "" }, "unknown"],
    [{ type: "locked" }, "unknown"],
  ])("maps the native browser result %j to %s", async (result, expected) => {
    const openAuthSessionAsync = vi.fn().mockResolvedValue(result);

    const client = createSupabaseAuthSessionClient(makeSupabase(), {
      oauth: {
        redirectTo: "aqui-suena://auth/callback",
        openAuthSessionAsync,
      },
    });

    await expect(client.signInWithOAuth("facebook")).resolves.toBe(expected);
  });

  it("maps native OAuth start, exchange and browser failures", async () => {
    const openAuthSessionAsync = vi.fn().mockResolvedValue({
      type: "success",
      url: "aqui-suena://auth/callback?code=pkce-code",
    });

    const startFailing = createSupabaseAuthSessionClient(
      makeSupabase({
        signInWithOAuth: async () => ({ data: { url: null }, error: { status: 429 } }),
      }),
      {
        oauth: { redirectTo: "aqui-suena://auth/callback", openAuthSessionAsync },
      },
    );

    await expect(startFailing.signInWithOAuth("google")).resolves.toBe("too-many-attempts");
    expect(openAuthSessionAsync).not.toHaveBeenCalled();

    const missingUrl = createSupabaseAuthSessionClient(
      makeSupabase({
        signInWithOAuth: async () => ({ data: { url: "" }, error: null }),
      }),
      {
        oauth: { redirectTo: "aqui-suena://auth/callback", openAuthSessionAsync },
      },
    );

    await expect(missingUrl.signInWithOAuth("google")).resolves.toBe("unknown");

    const exchangeFailing = createSupabaseAuthSessionClient(
      makeSupabase({
        exchangeCodeForSession: async () => ({ data: { session: null }, error: { status: 429 } }),
      }),
      {
        oauth: { redirectTo: "aqui-suena://auth/callback", openAuthSessionAsync },
      },
    );

    await expect(exchangeFailing.signInWithOAuth("google")).resolves.toBe("too-many-attempts");

    const missingSession = createSupabaseAuthSessionClient(
      makeSupabase({
        exchangeCodeForSession: async () => ({ data: { session: null }, error: null }),
      }),
      {
        oauth: { redirectTo: "aqui-suena://auth/callback", openAuthSessionAsync },
      },
    );

    await expect(missingSession.signInWithOAuth("google")).resolves.toBe("unknown");

    const browserFailing = createSupabaseAuthSessionClient(makeSupabase(), {
      oauth: {
        redirectTo: "aqui-suena://auth/callback",
        openAuthSessionAsync: vi.fn().mockRejectedValue(new Error("browser failed")),
      },
    });

    await expect(browserFailing.signInWithOAuth("google")).resolves.toBe("unknown");
  });

  it("signs out", async () => {
    const supabase = makeSupabase();
    const client = createSupabaseAuthSessionClient(supabase);

    await client.signOut();

    expect(supabase.auth.signOut).toHaveBeenCalledOnce();
  });
});
