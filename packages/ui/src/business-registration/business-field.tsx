import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Input, Text, TextArea, YStack } from "tamagui";

export function BusinessField({
  testID,
  label,
  value,
  onChangeText,
  onBlur,
  error,
  placeholder,
  multiline = false,
  grow = false,
  minHeight,
}: {
  testID: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  placeholder?: string;
  multiline?: boolean;
  grow?: boolean;
  minHeight?: number;
}) {
  const sharedProps = {
    testID,
    "aria-label": label,
    "aria-invalid": error ? "true" : undefined,
    value,
    onChangeText,
    onBlur,
    placeholder,
    placeholderTextColor: "muted",
    px: 14,
    bg: "surface2",
    color: "text",
    fontSize: 15,
    borderWidth: 1,
    borderColor: error ? "error" : "borderColor",
    rounded: 14,
  } as const;

  return (
    <YStack width="100%" gap={4} minW={0} flex={grow ? 1 : undefined} minH={grow ? 0 : undefined}>
      <FittedLabel text={label} />
      {multiline ? (
        <TextArea
          {...sharedProps}
          minH={grow ? 0 : (minHeight ?? 48)}
          flex={grow ? 1 : undefined}
          py={12}
          resize="none"
        />
      ) : (
        <Input {...sharedProps} minH={48} />
      )}
      {error ? (
        <Text color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
