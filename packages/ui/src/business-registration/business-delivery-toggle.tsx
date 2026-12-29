import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack, YStack } from "tamagui";

export function BusinessDeliveryToggle({
  testID,
  label,
  value,
  onToggle,
}: {
  testID: string;
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <XStack width="100%" items="center" justify="space-between" gap={12} minH={44}>
      <XStack flex={1} minW={0}>
        <FittedText text={label} maxFontSize={14} minFontSize={10} color="text" fontWeight="700" />
      </XStack>
      <Button
        testID={testID}
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        onPress={onToggle}
        width={44}
        height={26}
        minH={26}
        p={0}
        rounded={999}
        borderWidth={1}
        borderColor="borderColor"
        bg={value ? "accent" : "surface2"}
        justify="flex-start"
        items="center"
      >
        <YStack
          width={20}
          height={20}
          rounded={999}
          bg={value ? "onAccent" : "muted"}
          ml={value ? 20 : 2}
        />
      </Button>
    </XStack>
  );
}
