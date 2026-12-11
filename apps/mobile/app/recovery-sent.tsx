import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailParam, authEmailPath } from "@aqui-suena/mobile/components/auth-routes";
import { RecoverySentScreen } from "@aqui-suena/ui/auth";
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
          onEnterCode={() => router.push(authEmailPath("/reset-password", email))}
        />
      )}
    </AuthRouteShell>
  );
}
