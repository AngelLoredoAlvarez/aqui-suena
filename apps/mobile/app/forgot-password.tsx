import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { ForgotPasswordScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authPostForgotPasswordPath } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function ForgotPasswordRoute() {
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
    <AuthRouteShell>
      {(variant) => (
        <ForgotPasswordScreen
          variant={variant}
          onSubmit={handleSubmit}
          loading={requestingPasswordReset}
          error={passwordResetRequestError}
        />
      )}
    </AuthRouteShell>
  );
}
