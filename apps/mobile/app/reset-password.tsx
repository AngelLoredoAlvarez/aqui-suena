import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authRoutes } from "@aqui-suena/mobile/components/auth-routes";
import { ResetPasswordScreen } from "@aqui-suena/ui/auth";
import { useRouter } from "expo-router";

export default function ResetPasswordRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <ResetPasswordScreen
          variant={variant}
          onSubmit={() => router.push(authRoutes.passwordUpdated)}
        />
      )}
    </AuthRouteShell>
  );
}
