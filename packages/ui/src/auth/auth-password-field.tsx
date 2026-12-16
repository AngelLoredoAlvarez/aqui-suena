import { fieldErrorText } from "@aqui-suena/ui/auth/field-error-text";
import type { AuthFieldError } from "@aqui-suena/ui/auth/rules/auth-validation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { useState } from "react";
import { Button, Input, isWeb, Text, XStack, YStack } from "tamagui";

export function AuthPasswordField({
  testID,
  label,
  value,
  onChangeText,
  error,
  autoComplete,
  onBlur,
  disabled = false,
}: {
  testID: string;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: AuthFieldError | null;
  autoComplete?: string;
  onBlur?: () => void;
  disabled?: boolean;
}) {
  const { dictionary } = useLocale();
  const [visible, setVisible] = useState(false);
  const message = error === null || error === undefined ? null : fieldErrorText(error, dictionary);

  return (
    <YStack width="100%" gap={4}>
      <FittedLabel text={label} />
      <XStack
        width="100%"
        items="center"
        minH={48}
        pr={4}
        bg="surface2"
        borderWidth={1}
        borderColor={error ? "error" : "borderColor"}
        rounded={14}
      >
        <Input
          testID={testID}
          aria-label={label}
          aria-invalid={error !== null && error !== undefined ? "true" : undefined}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          disabled={disabled}
          secureTextEntry={!visible}
          {...(isWeb ? { type: visible ? "text" : "password" } : {})}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          flex={1}
          minW={0}
          height={46}
          px={14}
          bg="transparent"
          color="text"
          fontSize={15}
          borderWidth={0}
          rounded={0}
        />
        <Button
          testID={`${testID}-visibility`}
          type="button"
          aria-label={visible ? dictionary.hidePassword : dictionary.showPassword}
          onPress={() => setVisible((current) => !current)}
          disabled={disabled}
          bg="transparent"
          borderWidth={0}
          circular
          minH={40}
          minW={40}
          items="center"
          justify="center"
        >
          <Icon name={visible ? "eye-off" : "eye"} size={20} tone="muted" />
        </Button>
      </XStack>
      {message === null ? null : (
        <Text color="error" fontSize={12}>
          {message}
        </Text>
      )}
    </YStack>
  );
}
