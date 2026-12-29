import { setApiAccessToken } from "@aqui-suena/api/client/core";
import type {
  AuthOAuthError,
  AuthOAuthProvider,
  AuthPasswordCredentials,
  AuthPasswordResetRequestError,
  AuthResendError,
  AuthSessionClient,
  AuthSessionSnapshot,
  AuthSessionUser,
  AuthSignInError,
  AuthSignUpCredentials,
  AuthSignUpError,
  AuthSignUpResult,
  AuthUpdatePasswordError,
  AuthVerifyOtpCredentials,
  AuthVerifyOtpError,
  AuthVerifyOtpResult,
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
  readonly oauthSigningIn: AuthOAuthProvider | null;
  readonly oauthError: AuthOAuthError | null;
  readonly signInWithOAuth: (provider: AuthOAuthProvider) => Promise<AuthOAuthError | null>;
  readonly signingUp: boolean;
  readonly signUpError: AuthSignUpError | null;
  readonly signUp: (credentials: AuthSignUpCredentials) => Promise<AuthSignUpResult>;
  readonly verifyingOtp: boolean;
  readonly verifyOtpError: AuthVerifyOtpError | null;
  readonly verifyOtp: (credentials: AuthVerifyOtpCredentials) => Promise<AuthVerifyOtpResult>;
  readonly resendingOtp: boolean;
  readonly resendError: AuthResendError | null;
  readonly resend: (email: string) => Promise<AuthResendError | null>;
  readonly requestingPasswordReset: boolean;
  readonly passwordResetRequestError: AuthPasswordResetRequestError | null;
  readonly requestPasswordReset: (email: string) => Promise<AuthPasswordResetRequestError | null>;
  readonly verifyingRecoveryOtp: boolean;
  readonly recoveryOtpError: AuthVerifyOtpError | null;
  readonly verifyRecoveryOtp: (
    credentials: AuthVerifyOtpCredentials,
  ) => Promise<AuthVerifyOtpResult>;
  readonly updatingPassword: boolean;
  readonly updatePasswordError: AuthUpdatePasswordError | null;
  readonly updatePassword: (password: string) => Promise<AuthUpdatePasswordError | null>;
  readonly signOut: () => Promise<void>;
  readonly clearError: () => void;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

export function AuthSessionProvider({
  client,
  initializing = false,
  children,
}: {
  client: AuthSessionClient | null;
  initializing?: boolean;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<AuthSessionSnapshot>(
    client === null && !initializing ? UNAUTHENTICATED_SESSION : LOADING_SESSION,
  );

  const [signingIn, setSigningIn] = useState(false);

  const [error, setError] = useState<AuthSignInError | null>(null);

  const [oauthSigningIn, setOAuthSigningIn] = useState<AuthOAuthProvider | null>(null);

  const [oauthError, setOAuthError] = useState<AuthOAuthError | null>(null);

  const [signingUp, setSigningUp] = useState(false);

  const [signUpError, setSignUpError] = useState<AuthSignUpError | null>(null);

  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [verifyOtpError, setVerifyOtpError] = useState<AuthVerifyOtpError | null>(null);

  const [resendingOtp, setResendingOtp] = useState(false);

  const [resendError, setResendError] = useState<AuthResendError | null>(null);

  const [requestingPasswordReset, setRequestingPasswordReset] = useState(false);

  const [passwordResetRequestError, setPasswordResetRequestError] =
    useState<AuthPasswordResetRequestError | null>(null);

  const [verifyingRecoveryOtp, setVerifyingRecoveryOtp] = useState(false);

  const [recoveryOtpError, setRecoveryOtpError] = useState<AuthVerifyOtpError | null>(null);

  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [updatePasswordError, setUpdatePasswordError] = useState<AuthUpdatePasswordError | null>(
    null,
  );

  const applySnapshot = useCallback((next: AuthSessionSnapshot) => {
    setSnapshot(next);
    setApiAccessToken(next.accessToken);
  }, []);

  useEffect(() => {
    if (client === null) {
      applySnapshot(initializing ? LOADING_SESSION : UNAUTHENTICATED_SESSION);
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
  }, [applySnapshot, client, initializing]);

  const signInWithPassword = useCallback(
    async (credentials: AuthPasswordCredentials): Promise<AuthSignInError | null> => {
      if (client === null) {
        setError("invalid-credentials");
        return "invalid-credentials";
      }

      setError(null);
      setOAuthError(null);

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

  const signInWithOAuth = useCallback(
    async (provider: AuthOAuthProvider): Promise<AuthOAuthError | null> => {
      if (client === null) {
        setOAuthError("unknown");

        return "unknown";
      }

      setError(null);

      setOAuthError(null);

      setOAuthSigningIn(provider);

      try {
        const failure = await client.signInWithOAuth(provider);

        if (failure !== null) {
          setOAuthError(failure);

          return failure;
        }

        applySnapshot(await client.getSession());

        return null;
      } catch {
        setOAuthError("unknown");

        return "unknown";
      } finally {
        setOAuthSigningIn(null);
      }
    },
    [applySnapshot, client],
  );

  const signUp = useCallback(
    async (credentials: AuthSignUpCredentials): Promise<AuthSignUpResult> => {
      if (client === null) {
        setSignUpError("unknown");

        return { status: "error", error: "unknown" };
      }

      setSignUpError(null);

      setSigningUp(true);

      try {
        const result = await client.signUp(credentials);

        if (result.status === "error") {
          setSignUpError(result.error);

          return result;
        }

        if (result.status === "authenticated") {
          applySnapshot(result.session);
        }

        return result;
      } catch {
        setSignUpError("unknown");

        return { status: "error", error: "unknown" };
      } finally {
        setSigningUp(false);
      }
    },
    [applySnapshot, client],
  );

  const verifyOtp = useCallback(
    async (credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult> => {
      if (client === null) {
        setVerifyOtpError("invalid-code");

        return { status: "error", error: "invalid-code" };
      }

      setVerifyOtpError(null);

      setVerifyingOtp(true);

      try {
        const result = await client.verifyOtp(credentials);

        if (result.status === "error") {
          setVerifyOtpError(result.error);

          return result;
        }

        applySnapshot(result.session);

        return result;
      } catch {
        setVerifyOtpError("invalid-code");

        return { status: "error", error: "invalid-code" };
      } finally {
        setVerifyingOtp(false);
      }
    },
    [applySnapshot, client],
  );

  const resend = useCallback(
    async (email: string): Promise<AuthResendError | null> => {
      if (client === null) {
        setResendError("unknown");

        return "unknown";
      }

      setResendError(null);

      setResendingOtp(true);

      try {
        const failure = await client.resend(email);

        if (failure !== null) {
          setResendError(failure);

          return failure;
        }

        setVerifyOtpError(null);
        return null;
      } catch {
        setResendError("unknown");

        return "unknown";
      } finally {
        setResendingOtp(false);
      }
    },
    [client],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthPasswordResetRequestError | null> => {
      if (client === null) {
        setPasswordResetRequestError("unknown");

        return "unknown";
      }

      setPasswordResetRequestError(null);

      setRequestingPasswordReset(true);

      try {
        const failure = await client.requestPasswordReset(email);

        if (failure !== null) {
          setPasswordResetRequestError(failure);

          return failure;
        }

        return null;
      } catch {
        setPasswordResetRequestError("unknown");

        return "unknown";
      } finally {
        setRequestingPasswordReset(false);
      }
    },
    [client],
  );

  const verifyRecoveryOtp = useCallback(
    async (credentials: AuthVerifyOtpCredentials): Promise<AuthVerifyOtpResult> => {
      if (client === null) {
        setRecoveryOtpError("invalid-code");

        return { status: "error", error: "invalid-code" };
      }

      setRecoveryOtpError(null);

      setVerifyingRecoveryOtp(true);

      try {
        const result = await client.verifyRecoveryOtp(credentials);

        if (result.status === "error") {
          setRecoveryOtpError(result.error);

          return result;
        }

        applySnapshot(result.session);

        return result;
      } catch {
        setRecoveryOtpError("invalid-code");

        return { status: "error", error: "invalid-code" };
      } finally {
        setVerifyingRecoveryOtp(false);
      }
    },
    [applySnapshot, client],
  );

  const updatePassword = useCallback(
    async (password: string): Promise<AuthUpdatePasswordError | null> => {
      if (client === null) {
        setUpdatePasswordError("unknown");

        return "unknown";
      }

      setUpdatePasswordError(null);

      setUpdatingPassword(true);

      try {
        const failure = await client.updatePassword(password);

        if (failure !== null) {
          setUpdatePasswordError(failure);

          return failure;
        }

        return null;
      } catch {
        setUpdatePasswordError("unknown");

        return "unknown";
      } finally {
        setUpdatingPassword(false);
      }
    },
    [client],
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
      oauthSigningIn,
      oauthError,
      signInWithOAuth,
      signingUp,
      signUpError,
      signUp,
      verifyingOtp,
      verifyOtpError,
      verifyOtp,
      resendingOtp,
      resendError,
      resend,
      requestingPasswordReset,
      passwordResetRequestError,
      requestPasswordReset,
      verifyingRecoveryOtp,
      recoveryOtpError,
      verifyRecoveryOtp,
      updatingPassword,
      updatePasswordError,
      updatePassword,
      signOut,
      clearError,
    }),
    [
      clearError,
      error,
      oauthError,
      oauthSigningIn,
      passwordResetRequestError,
      recoveryOtpError,
      requestPasswordReset,
      requestingPasswordReset,
      resend,
      resendError,
      resendingOtp,
      signInWithOAuth,
      signInWithPassword,
      signOut,
      signUp,
      signUpError,
      signingIn,
      signingUp,
      snapshot,
      updatePassword,
      updatePasswordError,
      updatingPassword,
      verifyOtp,
      verifyOtpError,
      verifyRecoveryOtp,
      verifyingOtp,
      verifyingRecoveryOtp,
    ],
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
