import { setApiAccessToken } from "@aqui-suena/api/client";
import type {
  AuthPasswordCredentials,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSessionUser,
  AuthSignInError,
} from "@aqui-suena/ui/auth/types";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const LOADING_SESSION: AuthSessionSnapshot = {
  status: "loading",
  accessToken: null,
  user: null,
};

const UNAUTHENTICATED_SESSION: AuthSessionSnapshot = {
  status: "unauthenticated",
  accessToken: null,
  user: null,
};

export type AuthSessionContextValue = {
  readonly status: AuthSessionSnapshot["status"];
  readonly accessToken: string | null;
  readonly user: AuthSessionUser | null;
  readonly signingIn: boolean;
  readonly error: AuthSignInError | null;
  readonly signInWithPassword: (
    credentials: AuthPasswordCredentials,
  ) => Promise<AuthSignInError | null>;
  readonly signOut: () => Promise<void>;
  readonly clearError: () => void;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

export function AuthSessionProvider({
  client,
  children,
}: {
  client: AuthSessionClient | null;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<AuthSessionSnapshot>(
    client === null ? UNAUTHENTICATED_SESSION : LOADING_SESSION,
  );

  const [signingIn, setSigningIn] = useState(false);

  const [error, setError] = useState<AuthSignInError | null>(null);

  const applySnapshot = useCallback((next: AuthSessionSnapshot) => {
    setSnapshot(next);
    setApiAccessToken(next.accessToken);
  }, []);

  useEffect(() => {
    if (client === null) {
      applySnapshot(UNAUTHENTICATED_SESSION);
      return;
    }

    let active = true;

    const unsubscribe = client.onAuthStateChange((next) => {
      if (active) {
        applySnapshot(next);
      }
    });

    void client
      .getSession()
      .then((next) => {
        if (active) {
          applySnapshot(next);
        }
      })
      .catch(() => {
        if (active) {
          applySnapshot(UNAUTHENTICATED_SESSION);
        }
      });

    return () => {
      active = false;
      unsubscribe();
      setApiAccessToken(null);
    };
  }, [applySnapshot, client]);

  const signInWithPassword = useCallback(
    async (credentials: AuthPasswordCredentials): Promise<AuthSignInError | null> => {
      if (client === null) {
        setError("invalid-credentials");
        return "invalid-credentials";
      }

      setError(null);

      setSigningIn(true);

      try {
        const failure = await client.signInWithPassword(credentials);

        if (failure !== null) {
          setError(failure);

          return failure;
        }

        applySnapshot(await client.getSession());

        return null;
      } catch {
        setError("invalid-credentials");

        return "invalid-credentials";
      } finally {
        setSigningIn(false);
      }
    },
    [applySnapshot, client],
  );

  const signOut = useCallback(async () => {
    if (client === null) {
      return;
    }

    try {
      await client.signOut();
    } catch {
      // The local session still has to clear when the provider call fails.
    } finally {
      applySnapshot(UNAUTHENTICATED_SESSION);
    }
  }, [applySnapshot, client]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      status: snapshot.status,
      accessToken: snapshot.accessToken,
      user: snapshot.user,
      signingIn,
      error,
      signInWithPassword,
      signOut,
      clearError,
    }),
    [clearError, error, signInWithPassword, signOut, signingIn, snapshot],
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession(): AuthSessionContextValue {
  const value = useContext(AuthSessionContext);

  if (value === null) {
    throw new Error("useAuthSession must be used within AuthSessionProvider");
  }

  return value;
}
