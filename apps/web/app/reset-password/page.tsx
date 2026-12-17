"use client";

import { ResetPasswordScreen, useAuthSession, VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { useLocale } from "@aqui-suena/ui/i18n";
import { authPostPasswordUpdatePath } from "@aqui-suena/web/app/auth-flow";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { authEmailFromParam } from "@aqui-suena/web/app/auth-routes";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ResetPasswordPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const email = authEmailFromParam(params.get("email"));
  const { dictionary } = useLocale();
  const [codeVerified, setCodeVerified] = useState(false);
  const {
    verifyRecoveryOtp,
    verifyingRecoveryOtp,
    recoveryOtpError,
    requestPasswordReset,
    requestingPasswordReset,
    updatePassword,
    updatingPassword,
    updatePasswordError,
  } = useAuthSession();

  const handleVerify = (token: string): void => {
    void verifyRecoveryOtp({ email, token }).then((result) => {
      if (result.status === "verified") {
        setCodeVerified(true);
      }
    });
  };

  const handleResend = (): void => {
    void requestPasswordReset(email);
  };

  const handleSubmit = (values: { password: string; confirmation: string }): void => {
    void updatePassword(values.password).then((failure) => {
      const destination = authPostPasswordUpdatePath(failure);

      if (destination !== null) {
        router.push(destination);
      }
    });
  };

  return (
    <AuthPageShell>
      {(variant) =>
        codeVerified ? (
          <ResetPasswordScreen
            variant={variant}
            onSubmit={handleSubmit}
            loading={updatingPassword}
            error={updatePasswordError}
          />
        ) : (
          <VerifyEmailScreen
            variant={variant}
            email={email}
            title={dictionary.recoverPasswordTitle}
            onVerify={handleVerify}
            onResend={handleResend}
            loading={verifyingRecoveryOtp}
            resending={requestingPasswordReset}
            error={recoveryOtpError}
          />
        )
      }
    </AuthPageShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
