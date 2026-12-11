"use client";

import { VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authEmailFromParam } from "@aqui-suena/web/app/auth-routes";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function VerifyEmailPageContent() {
  const params = useSearchParams();
  const email = authEmailFromParam(params.get("email"));

  return (
    <AuthPageShell>
      {(variant) => <VerifyEmailScreen variant={variant} email={email} />}
    </AuthPageShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
