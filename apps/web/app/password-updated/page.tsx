"use client";

import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function PasswordUpdatedPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
      {(variant) => (
        <PasswordUpdatedScreen variant={variant} onSignIn={() => router.push(authRoutes.signIn)} />
      )}
    </AuthPageShell>
  );
}
