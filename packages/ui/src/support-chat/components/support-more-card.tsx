import { Icon } from "@aqui-suena/ui/shared";
import { Button, Text, YStack } from "tamagui";

export type SupportMoreCardProps = {
  readonly testID: string;
  readonly label: string;
  readonly hiddenCount: number;
  readonly onPress: () => void;
};

export function SupportMoreCard({ testID, label, hiddenCount, onPress }: SupportMoreCardProps) {
  return (
    <Button
      testID={testID}
      type="button"
      self="flex-start"
      maxW="100%"
      minH={64}
      p={10}
      gap={10}
      items="center"
      justify="flex-start"
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={16}
      onPress={onPress}
    >
      <YStack
        width={44}
        height={44}
        shrink={0}
        bg="surface"
        rounded={12}
        items="center"
        justify="center"
      >
        <Text color="text" fontWeight="700" fontSize={14}>
          +{hiddenCount}
        </Text>
      </YStack>
      <Text color="text" fontWeight="700" fontSize={14} shrink={1} numberOfLines={1}>
        {label}
      </Text>
      <Icon name="chevron-down" size={18} tone="muted" />
    </Button>
  );
}
