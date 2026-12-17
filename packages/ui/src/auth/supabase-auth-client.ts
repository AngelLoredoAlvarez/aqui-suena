import type {
  AuthOAuthError,
  AuthOAuthProvider,
  AuthPasswordCredentials,
  AuthPasswordResetRequestError,
  AuthResendError,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSignInError,
  AuthSignUpCredentials,
  AuthSignUpError,
  AuthSignUpResult,
  AuthUpdatePasswordError,
  AuthVerifyOtpCredentials,
  AuthVerifyOtpError,
  AuthVerifyOtpResult,
} from "@aqui-suena/ui/auth/types";

export type SupabaseSessionLike =
  | {
      readonly access_token?: string | null;
      readonly user?: {
        readonly id?: string | null;
        readonly email?: string | null;
      } | null;
    }
  | null
  | undefined;

export type SupabaseAuthLike = {
  readonly auth: {
    getSession(): Promise<{
      readonly data: { readonly session: SupabaseSessionLike };
      readonly error?: unknown;
    }>;
    onAuthStateChange(callback: (event: string, session: SupabaseSessionLike) => void): {
      readonly data: { readonly subscription: { unsubscribe(): void } };
    };
    signInWithPassword(credentials: {
      readonly email: string;
      readonly password: string;
    }): Promise<{ readonly error?: unknown }>;
    signInWithOAuth(credentials: {
      readonly provider: AuthOAuthProvider;
      readonly options?: {
        readonly redirectTo?: string;
        readonly skipBrowserRedirect?: boolean;
      };
    }): Promise<{
      readonly data?: { readonly url?: string | null } | null;
      readonly error?: unknown;
    }>;
    exchangeCodeForSession(authCode: string): Promise<{
      readonly data?: { readonly session?: SupabaseSessionLike } | null;
      readonly error?: unknown;
    }>;
    signUp(credentials: {
      readonly email: string;
      readonly password: string;
      readonly options?: { readonly data?: Record<string, unknown> };
    }): Promise<{
      readonly data: { readonly session: SupabaseSessionLike };
      readonly error?: unknown;
    }>;
    verifyOtp(credentials: {
      readonly email: string;
      readonly token: string;
      readonly type: "email" | "recovery";
    }): Promise<{
      readonly data: { readonly session: SupabaseSessionLike };
      readonly error?: unknown;
    }>;
    resend(credentials: {
      readonly email: string;
      readonly type: "signup";
    }): Promise<{ readonly error?: unknown }>;
    resetPasswordForEmail(email: string): Promise<{ readonly error?: unknown }>;
    updateUser(attributes: { readonly password: string }): Promise<{ readonly error?: unknown }>;
    signOut(): Promise<{ readonly error?: unknown }>;
  };
};

export type SupabaseOAuthSessionResult = {
  readonly type: string;
  readonly url?: string | null;
};

export type SupabaseOAuthOpenSession = (
  authUrl: string,
  redirectTo: string,
) => Promise<SupabaseOAuthSessionResult>;

export type SupabaseOAuthOptions = {
  readonly redirectTo: string;
  readonly openAuthSessionAsync?: SupabaseOAuthOpenSession;
};

export type SupabaseAuthSessionClientOptions = {
  readonly oauth?: SupabaseOAuthOptions;
};

export type SupabaseOAuthCallback = {
  readonly code: string | null;
  readonly error: AuthOAuthError | null;
};

const UNAUTHENTICATED_SESSION: AuthSessionSnapshot = {
  status: "unauthenticated",
  accessToken: null,
  user: null,
};

export function authSessionSnapshotFromSupabase(session: SupabaseSessionLike): AuthSessionSnapshot {
  const accessToken = session?.access_token?.trim() ?? "";
  const userId = session?.user?.id?.trim() ?? "";

  if (accessToken.length === 0 || userId.length === 0) {
    return UNAUTHENTICATED_SESSION;
  }

  return {
    status: "authenticated",
    accessToken,
    user: {
      id: userId,
      email: session?.user?.email ?? null,
    },
  };
}

function errorField(error: unknown, key: string): unknown {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  return (error as Record<string, unknown>)[key];
}

function lowerString(value: unknown): string {
  return typeof value === "string" ? value.toLowerCase() : "";
}

function isRateLimitError(error: unknown): boolean {
  const status = errorField(error, "status");
  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));

  return (
    status === 429 ||
    code.includes("rate_limit") ||
    code.includes("too_many") ||
    message.includes("rate limit") ||
    message.includes("too many")
  );
}

export function authSignInErrorFromSupabase(error: unknown): AuthSignInError {
  return isRateLimitError(error) ? "too-many-attempts" : "invalid-credentials";
}

export function authOAuthErrorFromSupabase(error: unknown): AuthOAuthError {
  return isRateLimitError(error) ? "too-many-attempts" : "unknown";
}

function parseCallbackParams(url: string): { query: URLSearchParams; hash: URLSearchParams } {
  let queryString = "";
  let hashString = "";

  try {
    const parsed = new URL(url);
    queryString = parsed.search;
    hashString = parsed.hash;
  } catch {
    const hashIndex = url.indexOf("#");
    const beforeHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
    const queryIndex = beforeHash.indexOf("?");
    queryString = queryIndex >= 0 ? beforeHash.slice(queryIndex) : "";
    hashString = hashIndex >= 0 ? url.slice(hashIndex) : "";
  }

  return {
    query: new URLSearchParams(queryString),
    hash: new URLSearchParams(hashString.startsWith("#") ? hashString.slice(1) : hashString),
  };
}

function callbackParam(
  params: { query: URLSearchParams; hash: URLSearchParams },
  key: string,
): string | null {
  const value = params.query.get(key)?.trim() || params.hash.get(key)?.trim() || "";

  return value.length > 0 ? value : null;
}

export function supabaseOAuthCallbackFromUrl(url: string): SupabaseOAuthCallback {
  const params = parseCallbackParams(url);
  const errorValue = (
    callbackParam(params, "error_code") ?? callbackParam(params, "error")
  )?.toLowerCase();
  let error: AuthOAuthError | null = null;

  if (errorValue !== undefined) {
    error =
      errorValue === "access_denied" || errorValue === "cancelled" || errorValue === "canceled"
        ? "cancelled"
        : "unknown";
  }

  return {
    code: callbackParam(params, "code"),
    error,
  };
}

function isWeakPasswordError(error: unknown): boolean {
  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));

  return (
    code.includes("weak_password") ||
    message.includes("weak password") ||
    message.includes("weak and easy") ||
    message.includes("password should be")
  );
}

function isInvalidEmailError(error: unknown): boolean {
  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));

  return (
    code.includes("email_address_invalid") ||
    code.includes("validation_failed") ||
    message.includes("invalid email") ||
    message.includes("unable to validate email")
  );
}

export function authSignUpErrorFromSupabase(error: unknown): AuthSignUpError {
  if (isRateLimitError(error)) {
    return "too-many-attempts";
  }

  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));

  if (
    code.includes("already_exists") ||
    code.includes("email_exists") ||
    message.includes("already registered") ||
    message.includes("already exists")
  ) {
    return "email-in-use";
  }

  if (isWeakPasswordError(error)) {
    return "weak-password";
  }

  if (isInvalidEmailError(error)) {
    return "invalid-email";
  }

  return "unknown";
}

export function authVerifyOtpErrorFromSupabase(error: unknown): AuthVerifyOtpError {
  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));
  const expired =
    code.includes("expired") || (message.includes("expired") && !message.includes("invalid"));

  return expired ? "expired" : "invalid-code";
}

export function authResendErrorFromSupabase(error: unknown): AuthResendError {
  return isRateLimitError(error) ? "too-many-attempts" : "unknown";
}

export function authPasswordResetRequestErrorFromSupabase(
  error: unknown,
): AuthPasswordResetRequestError {
  if (isRateLimitError(error)) {
    return "too-many-attempts";
  }

  return isInvalidEmailError(error) ? "invalid-email" : "unknown";
}

export function authUpdatePasswordErrorFromSupabase(error: unknown): AuthUpdatePasswordError {
  return isWeakPasswordError(error) ? "weak-password" : "unknown";
}

export function createSupabaseAuthSessionClient(
  supabase: SupabaseAuthLike,
  options: SupabaseAuthSessionClientOptions = {},
): AuthSessionClient {
  const verifyOtpWithType = async (
    type: "email" | "recovery",
    credentials: AuthVerifyOtpCredentials,
  ): Promise<AuthVerifyOtpResult> => {
    const { data, error } = await supabase.auth.verifyOtp({
      email: credentials.email,
      token: credentials.token,
      type,
    });

    if (error !== null && error !== undefined) {
      return { status: "error", error: authVerifyOtpErrorFromSupabase(error) };
    }

    const session = authSessionSnapshotFromSupabase(data.session);

    if (session.status !== "authenticated") {
      return { status: "error", error: "invalid-code" };
    }

    return { status: "verified", session };
  };

  const completeNativeOAuth = async (callbackUrl: string): Promise<AuthOAuthError | null> => {
    const callback = supabaseOAuthCallbackFromUrl(callbackUrl);

    if (callback.error !== null) {
      return callback.error;
    }

    if (callback.code === null) {
      return "unknown";
    }

    const { data, error } = await supabase.auth.exchangeCodeForSession(callback.code);

    if (error !== null && error !== undefined) {
      return authOAuthErrorFromSupabase(error);
    }

    const session = authSessionSnapshotFromSupabase(data?.session);

    return session.status === "authenticated" ? null : "unknown";
  };

  return {
    async getSession(): Promise<AuthSessionSnapshot> {
      const { data, error } = await supabase.auth.getSession();

      if (error !== null && error !== undefined) {
        return UNAUTHENTICATED_SESSION;
      }

      return authSessionSnapshotFromSupabase(data.session);
    },

    onAuthStateChange(listener) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        listener(authSessionSnapshotFromSupabase(session));
      });

      return () => data.subscription.unsubscribe();
    },

    async signInWithPassword(
      credentials: AuthPasswordCredentials,
    ): Promise<AuthSignInError | null> {
      const { error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error === null || error === undefined) {
        return null;
      }

      return authSignInErrorFromSupabase(error);
    },

    async signInWithOAuth(provider: AuthOAuthProvider): Promise<AuthOAuthError | null> {
      const oauth = options.oauth;
      const redirectTo = oauth?.redirectTo.trim() ?? "";

      try {
        if (oauth?.openAuthSessionAsync !== undefined) {
          if (redirectTo.length === 0) {
            return "unknown";
          }

          const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
              redirectTo,
              skipBrowserRedirect: true,
            },
          });

          if (error !== null && error !== undefined) {
            return authOAuthErrorFromSupabase(error);
          }

          const authUrl = data?.url?.trim() ?? "";

          if (authUrl.length === 0) {
            return "unknown";
          }

          const result = await oauth.openAuthSessionAsync(authUrl, redirectTo);

          if (result.type === "cancel" || result.type === "dismiss") {
            return "cancelled";
          }

          if (result.type !== "success") {
            return "unknown";
          }

          const callbackUrl = result.url?.trim() ?? "";

          if (callbackUrl.length === 0) {
            return "unknown";
          }

          return await completeNativeOAuth(callbackUrl);
        }

        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          ...(redirectTo.length === 0 ? {} : { options: { redirectTo } }),
        });

        if (error !== null && error !== undefined) {
          return authOAuthErrorFromSupabase(error);
        }

        const authUrl = data?.url?.trim() ?? "";

        return authUrl.length === 0 ? "unknown" : null;
      } catch {
        return "unknown";
      }
    },

    async signUp(credentials: AuthSignUpCredentials): Promise<AuthSignUpResult> {
      const { data, error } = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        ...(credentials.locale === undefined
          ? {}
          : { options: { data: { locale: credentials.locale } } }),
      });

      if (error !== null && error !== undefined) {
        return { status: "error", error: authSignUpErrorFromSupabase(error) };
      }

      const session = authSessionSnapshotFromSupabase(data.session);

      if (session.status === "authenticated") {
        return { status: "authenticated", session };
      }

      return { status: "verification-required" };
    },

    async verifyOtp(credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult> {
      return verifyOtpWithType("email", credentials);
    },

    async resend(email: string): Promise<AuthResendError | null> {
      const { error } = await supabase.auth.resend({
        email,
        type: "signup",
      });

      if (error === null || error === undefined) {
        return null;
      }

      return authResendErrorFromSupabase(error);
    },

    async requestPasswordReset(email: string): Promise<AuthPasswordResetRequestError | null> {
      const { error } = await supabase.auth.resetPasswordForEmail(email);

      if (error === null || error === undefined) {
        return null;
      }

      return authPasswordResetRequestErrorFromSupabase(error);
    },

    async verifyRecoveryOtp(credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult> {
      return verifyOtpWithType("recovery", credentials);
    },

    async updatePassword(password: string): Promise<AuthUpdatePasswordError | null> {
      const { error } = await supabase.auth.updateUser({ password });

      if (error === null || error === undefined) {
        return null;
      }

      return authUpdatePasswordErrorFromSupabase(error);
    },

    async signOut(): Promise<void> {
      await supabase.auth.signOut();
    },
  };
}
