import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { RegisterScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function RegisterRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <RegisterScreen
          variant={variant}
          onSignIn={() => router.push(authRoutes.signIn)}
          onSubmit={(values) => router.push(authEmailPath(authRoutes.verifyEmail, values.email))}
        />
      )}
    </AuthRouteShell>
  );
}
