import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { useMobileOAuthSignIn } from "@aqui-suena/mobile/lib/auth-oauth";
import { LoginScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authRoutes } from "@aqui-suena/ui/auth/routes";
import { useRouter } from "expo-router";

export default function LoginRoute() {
  const router = useRouter();
  const startOAuth = useMobileOAuthSignIn();
  const { error, signInWithPassword, signingIn, oauthError, oauthSigningIn } = useAuthSession();

  const handleSubmit = (values: { email: string; password: string }): void => {
    void signInWithPassword(values).then((failure) => {
      if (failure === null) {
        router.push("/");
      }
    });
  };

  return (
    <AuthRouteShell>
      {(variant) => (
        <LoginScreen
          variant={variant}
          onSubmit={handleSubmit}
          onGoogle={() => startOAuth("google")}
          onFacebook={() => startOAuth("facebook")}
          loading={signingIn}
          error={error}
          socialLoading={oauthSigningIn}
          socialError={oauthError}
          onCreateAccount={() => router.push(authRoutes.createAccount)}
          onForgotPassword={() => router.push(authRoutes.forgotPassword)}
        />
      )}
    </AuthRouteShell>
  );
}
