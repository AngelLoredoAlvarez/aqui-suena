"use client";

import { LoginScreen } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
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
