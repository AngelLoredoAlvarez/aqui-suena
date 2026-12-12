import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authRoutes } from "@aqui-suena/mobile/components/auth-routes";
import { PasswordUpdatedScreen } from "@aqui-suena/ui/auth";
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
