import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function PasswordUpdatedRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <PasswordUpdatedScreen variant={variant} onSignIn={() => router.push(authRoutes.signIn)} />
      )}
    </AuthRouteShell>
  );
}
