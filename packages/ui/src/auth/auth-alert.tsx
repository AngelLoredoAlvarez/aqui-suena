import { Icon } from "@aqui-suena/ui/shared";
import { Text, XStack, YStack } from "tamagui";

export function AuthAlert({ message, testID }: { message: string; testID?: string }) {
  return (
    <XStack
      testID={testID}
      role="alert"
      aria-live="assertive"
      width="100%"
      items="flex-start"
      gap={10}
      p={12}
      bg="surface2"
      borderWidth={1}
      borderColor="error"
      rounded={16}
    >
      <YStack pt={1} shrink={0}>
        <Icon name="alert-triangle" size={20} tone="error" />
      </YStack>
      <Text flex={1} minW={0} color="text" fontSize={13} lineHeight={1.45}>
        {message}
      </Text>
    </XStack>
  );
}
