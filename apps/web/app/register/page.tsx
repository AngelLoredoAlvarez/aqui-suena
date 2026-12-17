"use client";

import {
  type AuthOAuthProvider,
  authPostRegisterPath,
  RegisterScreen,
  useAuthSession,
} from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useLocale } from "@aqui-suena/ui/i18n";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const { locale } = useLocale();
  const { signUp, signingUp, signUpError, signInWithOAuth, oauthSigningIn, oauthError } =
    useAuthSession();

  const handleSubmit = (values: { email: string; password: string }): void => {
    void signUp({ email: values.email, password: values.password, locale }).then((result) => {
      const destination = authPostRegisterPath(result, values.email);

      if (destination !== null) {
        router.push(destination);
      }
    });
  };

  const handleOAuth = (provider: AuthOAuthProvider): void => {
    void signInWithOAuth(provider);
  };

  return (
    <AuthPageShell>
      {(variant) => (
        <RegisterScreen
          variant={variant}
          onSignIn={() => router.push(authRoutes.signIn)}
          onSubmit={handleSubmit}
          onGoogle={() => handleOAuth("google")}
          onFacebook={() => handleOAuth("facebook")}
          loading={signingUp}
          error={signUpError}
          socialLoading={oauthSigningIn}
          socialError={oauthError}
        />
      )}
    </AuthPageShell>
  );
}
