import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { useMobileOAuthSignIn } from "@aqui-suena/mobile/lib/auth-oauth";
import { RegisterScreen, useAuthSession } from "@aqui-suena/ui/auth";
import { authPostRegisterPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import { useLocale } from "@aqui-suena/ui/i18n";
import { useRouter } from "expo-router";

export default function RegisterRoute() {
  const router = useRouter();
  const startOAuth = useMobileOAuthSignIn();
  const { locale } = useLocale();
  const { signUp, signingUp, signUpError, oauthSigningIn, oauthError } = useAuthSession();

  const handleSubmit = (values: { email: string; password: string }): void => {
    void signUp({ email: values.email, password: values.password, locale }).then((result) => {
      const destination = authPostRegisterPath(result, values.email);

      if (destination !== null) {
        router.push(destination);
      }
    });
  };

  return (
    <AuthRouteShell>
      {(variant) => (
        <RegisterScreen
          variant={variant}
          onSignIn={() => router.push(authRoutes.signIn)}
          onSubmit={handleSubmit}
          onGoogle={() => startOAuth("google")}
          onFacebook={() => startOAuth("facebook")}
          loading={signingUp}
          error={signUpError}
          socialLoading={oauthSigningIn}
          socialError={oauthError}
        />
      )}
    </AuthRouteShell>
  );
}
