import { Button, Text } from "tamagui";

export type SupportSuggestionButtonProps = {
  readonly testID: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly wrap?: boolean;
  readonly onPress: () => void;
};

export function SupportSuggestionButton({
  testID,
  label,
  disabled = false,
  wrap = false,
  onPress,
}: SupportSuggestionButtonProps) {
  return (
    <Button
      testID={testID}
      type="button"
      minH={30}
      height={wrap ? undefined : 30}
      py={wrap ? 6 : 0}
      px={10}
      shrink={wrap ? 1 : 0}
      maxW={wrap ? "100%" : undefined}
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={999}
      disabled={disabled}
      onPress={onPress}
    >
      <Text
        color="text"
        fontSize={12}
        fontWeight="600"
        lineHeight={wrap ? 1.3 : undefined}
        style={wrap ? { flexShrink: 1 } : undefined}
      >
        {label}
      </Text>
    </Button>
  );
}
