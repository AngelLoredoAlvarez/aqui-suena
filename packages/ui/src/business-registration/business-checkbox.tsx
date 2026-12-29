import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, Text, YStack } from "tamagui";

export function BusinessCheckbox({
  testID,
  label,
  checked,
  onToggle,
  error,
}: {
  testID: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
  error?: string | null;
}) {
  return (
    <YStack width="100%" gap={4}>
      <Button
        testID={testID}
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        onPress={onToggle}
        width="100%"
        px={0}
        py={0}
        minH={44}
        bg="transparent"
        borderWidth={0}
        items="flex-start"
        justify="flex-start"
        gap={10}
      >
        <YStack
          width={24}
          height={24}
          minW={24}
          rounded={6}
          borderWidth={2}
          borderColor={checked ? "accent" : "borderColor"}
          bg={checked ? "accent" : "transparent"}
          items="center"
          justify="center"
        >
          {checked ? <Icon name="check" size={16} tone="onAccent" /> : null}
        </YStack>
        <FittedText
          text={label}
          maxFontSize={13}
          minFontSize={10}
          color="text"
          numberOfLines={4}
          lineHeight={1.4}
        />
      </Button>
      {error ? (
        <Text color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
