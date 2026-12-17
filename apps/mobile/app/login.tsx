import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { LoginScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function LoginRoute() {
  const router = useRouter();
  const { error, signInWithPassword, signingIn } = useAuthSession();

  const handleSubmit = (values: { email: string; password: string }): void => {
    void signInWithPassword(values).then((failure) => {
      if (failure === null) {
        router.push("/");
      }
    });
  };

  return (
    <AuthRouteShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onSubmit={handleSubmit}
          loading={signingIn}
          error={error}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthRouteShell>
  );
}
