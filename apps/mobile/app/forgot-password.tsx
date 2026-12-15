import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { ForgotPasswordScreen } from "@aqui-suena/ui/auth";
import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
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
