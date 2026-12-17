import { useAuthSession } from "@aqui-suena/ui/auth";
import { authPostOAuthPath } from "@aqui-suena/ui/auth/routes";
import type { AuthOAuthProvider } from "@aqui-suena/ui/auth/types";
import { useRouter } from "expo-router";
import { useCallback } from "react";

export function useMobileOAuthSignIn(): (provider: AuthOAuthProvider) => void {
  const router = useRouter();
  const { signInWithOAuth } = useAuthSession();

  return useCallback(
    (provider: AuthOAuthProvider): void => {
      void signInWithOAuth(provider).then((failure) => {
        const destination = authPostOAuthPath(failure);

        if (destination !== null) {
          router.push(destination);
        }
      });
    },
    [router, signInWithOAuth],
  );
}
