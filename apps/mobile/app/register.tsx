import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailPath, authRoutes } from "@aqui-suena/mobile/components/auth-routes";
import { RegisterScreen } from "@aqui-suena/ui/auth";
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
