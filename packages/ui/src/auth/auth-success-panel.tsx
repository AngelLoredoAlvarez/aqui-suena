import { AuthSubmitButton } from "@aqui-suena/ui/auth/auth-submit-button";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Text, YStack } from "tamagui";

export function AuthSuccessPanel({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction?: () => void;
}) {
  return (
    <YStack width="100%" items="center" gap={12} py={12}>
      <YStack width={72} height={72} rounded={999} bg="surface2" items="center" justify="center">
        <Icon name="check" size={36} tone="ok" />
      </YStack>
      <FittedLabel
        text={title}
        color="text"
        fontWeight="700"
        maxFontSize={22}
        minFontSize={14}
        textAlign="center"
      />
      <Text style={{ textAlign: "center" }} color="muted" fontSize={14} lineHeight={1.45}>
        {body}
      </Text>
      <AuthSubmitButton label={actionLabel} loadingLabel={actionLabel} onPress={onAction} />
    </YStack>
  );
}
