import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { LoginScreen } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function LoginRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthRouteShell>
  );
}
