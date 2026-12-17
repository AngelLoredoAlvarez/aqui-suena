"use client";

import {
  type AuthOAuthError,
  type AuthOAuthProvider,
  LoginScreen,
  useAuthSession,
} from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { webOAuthErrorFromSearch } from "@aqui-suena/web/app/auth-routes";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();

  const { error, signInWithOAuth, signInWithPassword, signingIn, oauthError, oauthSigningIn } =
    useAuthSession();

  const [callbackOAuthError, setCallbackOAuthError] = useState<AuthOAuthError | null>(null);

  useEffect(() => {
    const callbackError = webOAuthErrorFromSearch(window.location.search);

    if (callbackError === null) {
      return;
    }

    setCallbackOAuthError(callbackError);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const handleSubmit = (values: { email: string; password: string }): void => {
    setCallbackOAuthError(null);
    void signInWithPassword(values).then((failure) => {
      if (failure === null) {
        router.push("/");
      }
    });
  };

  const handleOAuth = (provider: AuthOAuthProvider): void => {
    setCallbackOAuthError(null);
    void signInWithOAuth(provider);
  };

  return (
    <AuthPageShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onSubmit={handleSubmit}
          onGoogle={() => handleOAuth("google")}
          onFacebook={() => handleOAuth("facebook")}
          loading={signingIn}
          error={error}
          socialLoading={oauthSigningIn}
          socialError={callbackOAuthError ?? oauthError}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthPageShell>
  );
}
