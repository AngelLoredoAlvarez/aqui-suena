import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSuccessPanel } from "@aqui-suena/ui/auth/auth-success-panel";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { YStack } from "tamagui";

export function PasswordUpdatedScreen({
  variant,
  onSignIn,
}: {
  variant: AuthVariant;
  onSignIn?: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.newPasswordTitle}
      cardWidth={variant === "web" ? 560 : 600}
      testID="password-updated-screen"
    >
      <YStack width="100%">
        <AuthSuccessPanel
          title={dictionary.passwordUpdatedTitle}
          body={dictionary.passwordUpdatedBody}
          actionLabel={dictionary.signIn}
          onAction={onSignIn}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
