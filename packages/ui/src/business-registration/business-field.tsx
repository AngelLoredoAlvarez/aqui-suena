import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Input, Text, YStack } from "tamagui";

export function BusinessField({
  testID,
  label,
  value,
  onChangeText,
  error,
}: {
  testID: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
}) {
  return (
    <YStack width="100%" gap={4} minW={0}>
      <FittedLabel text={label} />
      <Input
        testID={testID}
        aria-label={label}
        aria-invalid={error ? "true" : undefined}
        value={value}
        onChangeText={onChangeText}
        minH={48}
        px={14}
        bg="surface2"
        color="text"
        fontSize={15}
        borderWidth={1}
        borderColor={error ? "error" : "borderColor"}
        rounded={14}
      />
      {error ? (
        <Text color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
