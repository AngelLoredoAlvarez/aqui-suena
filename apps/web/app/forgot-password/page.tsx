"use client";

import { ForgotPasswordScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authPostForgotPasswordPath } from "@aqui-suena/web/app/auth-flow";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { requestPasswordReset, requestingPasswordReset, passwordResetRequestError } =
    useAuthSession();

  const handleSubmit = (values: { email: string }): void => {
    void requestPasswordReset(values.email).then((failure) => {
      const destination = authPostForgotPasswordPath(failure, values.email);

      if (destination !== null) {
        router.push(destination);
      }
    });
  };

  return (
    <AuthPageShell>
      {(variant) => (
        <ForgotPasswordScreen
          variant={variant}
          onSubmit={handleSubmit}
          loading={requestingPasswordReset}
          error={passwordResetRequestError}
        />
      )}
    </AuthPageShell>
  );
}
