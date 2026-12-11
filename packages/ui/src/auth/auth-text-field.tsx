import { fieldErrorText } from "@aqui-suena/ui/auth/field-error-text";
import type { AuthFieldError } from "@aqui-suena/ui/auth/rules/auth-validation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Input, Text, YStack } from "tamagui";

export function AuthTextField({
  testID,
  label,
  value,
  onChangeText,
  error,
  type = "text",
  autoComplete,
  onBlur,
  disabled = false,
}: {
  testID: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: AuthFieldError | null;
  type?: "text" | "email";
  autoComplete?: string;
  onBlur?: () => void;
  disabled?: boolean;
}) {
  const { dictionary } = useLocale();
  const message = error === null || error === undefined ? null : fieldErrorText(error, dictionary);

  return (
    <YStack width="100%" gap={4}>
      <FittedLabel text={label} />
      <Input
        testID={testID}
        aria-label={label}
        aria-invalid={error !== null && error !== undefined ? "true" : undefined}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        disabled={disabled}
        keyboardType={type === "email" ? "email-address" : "default"}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={autoComplete}
        minH={48}
        px={14}
        bg="surface2"
        color="text"
        fontSize={15}
        borderWidth={1}
        borderColor={error ? "error" : "borderColor"}
        rounded={14}
      />
      {message === null ? null : (
        <Text color="error" fontSize={12}>
          {message}
        </Text>
      )}
    </YStack>
  );
}
