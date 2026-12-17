import type {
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
} from "@aqui-suena/ui/auth";

export type SupabaseAuthConfig = {
  readonly url: string;
  readonly anonKey: string;
};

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

const UNAUTHENTICATED_SESSION: AuthSessionSnapshot = {
  status: "unauthenticated",
  accessToken: null,
  user: null,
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

export function createSupabaseAuthSessionClient(supabase: SupabaseAuthLike): AuthSessionClient {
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
