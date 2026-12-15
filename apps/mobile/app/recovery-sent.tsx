import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { RecoverySentScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function RecoverySentRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = authEmailParam(params.email);

  return (
    <AuthRouteShell>
      {(variant) => (
        <RecoverySentScreen
          variant={variant}
          email={email}
          onEnterCode={() => router.push(authEmailPath(authRoutes.resetPassword, email))}
        />
      )}
    </AuthRouteShell>
  );
}
