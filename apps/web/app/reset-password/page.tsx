"use client";

import { ResetPasswordScreen } from "@aqui-suena/ui/auth";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authRoutes } from "@aqui-suena/web/app/auth-routes";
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
