import type {
  AuthPasswordCredentials,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSignInError,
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

export function authSignInErrorFromSupabase(error: unknown): AuthSignInError {
  const status = errorField(error, "status");
  const code = lowerString(errorField(error, "code"));
  const message = lowerString(errorField(error, "message"));

  if (
    status === 429 ||
    code.includes("rate_limit") ||
    code.includes("too_many") ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "too-many-attempts";
  }

  return "invalid-credentials";
}

export function createSupabaseAuthSessionClient(supabase: SupabaseAuthLike): AuthSessionClient {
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

    async signOut(): Promise<void> {
      await supabase.auth.signOut();
    },
  };
}
