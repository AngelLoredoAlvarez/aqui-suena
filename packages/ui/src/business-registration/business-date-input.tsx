import {
  formatBusinessDateValue,
  maskBusinessDateInput,
  parseBusinessDateInput,
} from "@aqui-suena/ui/business-registration/rules/schedule";
import { useLocalizedField } from "@aqui-suena/ui/business-registration/use-localized-field";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Input } from "tamagui";

export function BusinessDateInput({
  testID,
  label,
  value,
  placeholder,
  onChange,
}: {
  readonly testID: string;
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly onChange: (value: string) => void;
}) {
  const { locale } = useLocale();
  const field = useLocalizedField({
    value,
    locale,
    format: formatBusinessDateValue,
    sanitize: maskBusinessDateInput,
    parse: parseBusinessDateInput,
    onCommit: onChange,
  });

  return (
    <Input
      testID={testID}
      aria-label={label}
      value={field.displayValue}
      placeholder={placeholder}
      placeholderTextColor="muted"
      onChangeText={field.onChangeText}
      width="100%"
      maxW="100%"
      minW={0}
      minH={44}
      px={12}
      bg="surface"
      color="text"
      fontSize={14}
      borderWidth={1}
      borderColor="borderColor"
      rounded={12}
    />
  );
}
