import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { AuthSuccessPanel } from "@aqui-suena/ui/auth/auth-success-panel";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { YStack } from "tamagui";

export function RecoverySentScreen({
  variant,
  email,
  onEnterCode,
}: {
  variant: AuthVariant;
  email: string;
  onEnterCode?: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.recoverPasswordTitle}
      titleAlign="center"
      cardWidth={variant === "web" ? 560 : 600}
      testID="recovery-sent-screen"
    >
      <YStack width="100%">
        <AuthSuccessPanel
          title={dictionary.checkEmailTitle}
          body={dictionary.checkEmailBody(email)}
          actionLabel={dictionary.enterCodeAction}
          onAction={onEnterCode}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
