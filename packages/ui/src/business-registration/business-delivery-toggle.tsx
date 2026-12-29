import { Button, Text, XStack, YStack } from "tamagui";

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
      <Text color="text" fontSize={14} fontWeight="700">
        {label}
      </Text>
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
