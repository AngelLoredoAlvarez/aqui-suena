import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { authEmailPath, authRoutes } from "@aqui-suena/mobile/components/auth-routes";
import { ForgotPasswordScreen } from "@aqui-suena/ui/auth";
import { useRouter } from "expo-router";

export default function ForgotPasswordRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <ForgotPasswordScreen
          variant={variant}
          onSubmit={(values) => router.push(authEmailPath(authRoutes.recoverySent, values.email))}
        />
      )}
    </AuthRouteShell>
  );
}
