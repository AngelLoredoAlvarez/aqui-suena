import { useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";
import { useEffect } from "react";

export default function AuthCallbackRoute() {
  const router = useRouter();
  const { oauthSigningIn, status } = useAuthSession();

  useEffect(() => {
    if (oauthSigningIn !== null || status === "loading") {
      return;
    }

    router.replace(status === "authenticated" ? "/" : authRoutes.signIn);
  }, [oauthSigningIn, router, status]);

  return null;
}
