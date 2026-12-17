import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { ResetPasswordScreen, useAuthSession, VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { authPostPasswordUpdatePath } from "@aqui-suena/ui/auth/routes";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";

export default function ResetPasswordRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = authEmailParam(params.email);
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
    <AuthRouteShell>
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
            titleAlign="center"
            onVerify={handleVerify}
            onResend={handleResend}
            loading={verifyingRecoveryOtp}
            resending={requestingPasswordReset}
            error={recoveryOtpError}
          />
        )
      }
    </AuthRouteShell>
  );
}
