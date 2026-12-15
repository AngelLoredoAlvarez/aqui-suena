"use client";

import { RegisterScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
      {(variant) => (
        <RegisterScreen
          variant={variant}
          onSignIn={() => router.push(authRoutes.signIn)}
          onSubmit={(values) => router.push(authEmailPath(authRoutes.verifyEmail, values.email))}
        />
      )}
    </AuthPageShell>
  );
}
