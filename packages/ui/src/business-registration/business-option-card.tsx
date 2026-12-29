import type { IconName } from "@aqui-suena/ui/shared";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, Text, XStack, YStack } from "tamagui";

export function BusinessOptionCard({
  testID,
  label,
  hint,
  selected,
  onPress,
  icon,
  initial,
}: {
  testID: string;
  label: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  initial?: string;
}) {
  return (
    <Button
      testID={testID}
      type="button"
      role="button"
      aria-pressed={selected}
      aria-label={label}
      onPress={onPress}
      position="relative"
      minH={64}
      flex={1}
      px={12}
      py={12}
      bg="surface"
      borderWidth={2}
      borderColor={selected ? "accent" : "borderColor"}
      rounded={20}
      items="center"
      justify="flex-start"
      gap={10}
      textAlign="left"
    >
      <YStack
        width={36}
        height={36}
        minW={36}
        rounded={999}
        bg="surface2"
        items="center"
        justify="center"
      >
        {icon !== undefined ? (
          <Icon name={icon} size={20} tone="accent" />
        ) : (
          <Text color="accent" fontSize={16} fontWeight="700">
            {initial}
          </Text>
        )}
      </YStack>
      <YStack flex={1} minW={0} gap={2} items="flex-start">
        <XStack width="100%" minW={0}>
          <FittedText
            text={label}
            maxFontSize={15}
            minFontSize={10}
            color="text"
            fontWeight="700"
          />
        </XStack>
        <XStack width="100%" minW={0}>
          <FittedText text={hint} maxFontSize={12} minFontSize={9} color="muted" />
        </XStack>
      </YStack>
      {selected ? (
        <YStack
          position="absolute"
          t={10}
          r={10}
          width={24}
          height={24}
          rounded={999}
          bg="accent"
          items="center"
          justify="center"
        >
          <Icon name="check" size={16} tone="onAccent" />
        </YStack>
      ) : null}
    </Button>
  );
}
