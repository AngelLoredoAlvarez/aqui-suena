"use client";

import { useAuthSession, VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { authPostVerifyPath } from "@aqui-suena/web/app/auth-flow";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authEmailFromParam } from "@aqui-suena/web/app/auth-routes";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function VerifyEmailPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const email = authEmailFromParam(params.get("email"));
  const { verifyOtp, verifyingOtp, verifyOtpError, resend, resendingOtp } = useAuthSession();

  const handleVerify = (token: string): void => {
    void verifyOtp({ email, token }).then((result) => {
      const destination = authPostVerifyPath(result);

      if (destination !== null) {
        router.push(destination);
      }
    });
  };

  const handleResend = (): void => {
    void resend(email);
  };

  return (
    <AuthPageShell>
      {(variant) => (
        <VerifyEmailScreen
          variant={variant}
          email={email}
          onVerify={handleVerify}
          onResend={handleResend}
          loading={verifyingOtp}
          resending={resendingOtp}
          error={verifyOtpError}
        />
      )}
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
