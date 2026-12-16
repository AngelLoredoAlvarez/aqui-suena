"use client";

import { LoginScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const { error, signInWithPassword, signingIn } = useAuthSession();

  const handleSubmit = (values: { email: string; password: string }): void => {
    void signInWithPassword(values).then((failure) => {
      if (failure === null) {
        router.push("/");
      }
    });
  };

  return (
    <AuthPageShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onSubmit={handleSubmit}
          loading={signingIn}
          error={error}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthPageShell>
  );
}
