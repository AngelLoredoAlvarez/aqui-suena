"use client";

import { LoginScreen } from "@aqui-suena/ui/auth";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authRoutes } from "@aqui-suena/web/app/auth-routes";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthPageShell>
  );
}
