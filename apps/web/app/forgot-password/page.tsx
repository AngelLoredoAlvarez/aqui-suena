"use client";

import { ForgotPasswordScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
      {(variant) => (
        <ForgotPasswordScreen
          variant={variant}
          onSubmit={(values) => router.push(authEmailPath(authRoutes.recoverySent, values.email))}
        />
      )}
    </AuthPageShell>
  );
}
