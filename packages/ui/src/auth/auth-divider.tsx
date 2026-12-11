import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { XStack, YStack } from "tamagui";

export function AuthDivider() {
  const { dictionary } = useLocale();

  return (
    <XStack width="100%" items="center" gap={10}>
      <YStack flex={1} height={1} bg="borderColor" />
      <FittedText
        text={dictionary.orWithEmail}
        maxFontSize={13}
        minFontSize={10}
        color="muted"
        fill={false}
      />
      <YStack flex={1} height={1} bg="borderColor" />
    </XStack>
  );
}
