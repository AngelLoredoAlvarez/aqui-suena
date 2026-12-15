"use client";

import { ResetPasswordScreen } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
      {(variant) => (
        <ResetPasswordScreen
          variant={variant}
          onSubmit={() => router.push(authRoutes.passwordUpdated)}
        />
      )}
    </AuthPageShell>
  );
}
