import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { useAuthSession, VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { authPostVerifyPath } from "@aqui-suena/ui/auth/routes";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function VerifyEmailRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = authEmailParam(params.email);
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
    <AuthRouteShell>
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
    </AuthRouteShell>
  );
}
