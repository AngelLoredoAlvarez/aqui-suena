import { Icon } from "@aqui-suena/ui/shared";
import { Text, XStack } from "tamagui";

export function BusinessFormAlert({ message }: { message: string | null }) {
  if (message === null) {
    return null;
  }

  return (
    <XStack
      role="alert"
      width="100%"
      items="center"
      gap={10}
      p={12}
      bg="surface2"
      borderWidth={1}
      borderColor="error"
      rounded={16}
    >
      <Icon name="alert-triangle" size={20} tone="error" />
      <Text flex={1} color="text" fontSize={13} lineHeight={1.4}>
        {message}
      </Text>
    </XStack>
  );
}
