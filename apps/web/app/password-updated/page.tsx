"use client";

import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authRoutes } from "@aqui-suena/web/app/auth-routes";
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
