import { fetchBusinessDraft } from "@aqui-suena/api/client/business-draft";
import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { businessRegistrationRoutes } from "@aqui-suena/ui/business-registration/routes";
import { businessRegistrationResumePath } from "@aqui-suena/ui/business-registration/step-navigation";
import { OwnerHomeScreen } from "@aqui-suena/ui/owner/owner-home-screen";
import { useRouter } from "expo-router";
import { useCallback } from "react";

export default function OwnerHomeRoute() {
  const router = useRouter();
  const { status, signOut } = useAuthSession();

  const requireLogin = useCallback(() => {
    router.replace(authRoutes.signIn);
  }, [router]);

  const registerBusiness = useCallback(() => {
    void fetchBusinessDraft()
      .then((draft) => {
        router.push(
          draft === null
            ? businessRegistrationRoutes.category
            : businessRegistrationResumePath(draft.classification, draft.details, draft.plan),
        );
      })
      .catch(() => {
        router.push(businessRegistrationRoutes.category);
      });
  }, [router]);

  const handleSignOut = useCallback(() => {
    void signOut()
      .catch(() => {})
      .finally(() => router.push("/"));
  }, [router, signOut]);

  return (
    <AuthRouteShell>
      {(variant) => (
        <OwnerHomeScreen
          variant={variant}
          sessionStatus={status}
          onRequireLogin={requireLogin}
          onRegisterBusiness={registerBusiness}
          onSignOut={handleSignOut}
        />
      )}
    </AuthRouteShell>
  );
}
