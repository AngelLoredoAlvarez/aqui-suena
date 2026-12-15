"use client";

import { RecoverySentScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authEmailFromParam } from "@aqui-suena/web/app/auth-routes";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function RecoverySentPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const email = authEmailFromParam(params.get("email"));

  return (
    <AuthPageShell>
      {(variant) => (
        <RecoverySentScreen
          variant={variant}
          email={email}
          onEnterCode={() => router.push(authEmailPath(authRoutes.resetPassword, email))}
        />
      )}
    </AuthPageShell>
  );
}

export default function RecoverySentPage() {
  return (
    <Suspense fallback={null}>
      <RecoverySentPageContent />
    </Suspense>
  );
}
