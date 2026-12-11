import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailParam } from "@aqui-suena/mobile/components/auth-routes";
import { VerifyEmailScreen } from "@aqui-suena/ui/auth";
import { useLocalSearchParams } from "expo-router";

export default function VerifyEmailRoute() {
  const params = useLocalSearchParams<{ email?: string }>();

  return (
    <AuthRouteShell>
      {(variant) => <VerifyEmailScreen variant={variant} email={authEmailParam(params.email)} />}
    </AuthRouteShell>
  );
}
