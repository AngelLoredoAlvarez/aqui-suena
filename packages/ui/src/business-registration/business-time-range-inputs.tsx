import { useBusinessTimeField } from "@aqui-suena/ui/business-registration/use-business-time-field";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Input, Text, XStack } from "tamagui";

export function BusinessTimeRangeInputs({
  testID,
  open,
  close,
  openTestID,
  closeTestID,
  openLabel,
  closeLabel,
  onChangeOpen,
  onChangeClose,
}: {
  readonly testID?: string;
  readonly open: string;
  readonly close: string;
  readonly openTestID: string;
  readonly closeTestID: string;
  readonly openLabel: string;
  readonly closeLabel: string;
  readonly onChangeOpen: (value: string) => void;
  readonly onChangeClose: (value: string) => void;
}) {
  const { dictionary } = useLocale();
  const openField = useBusinessTimeField({ value: open, onChange: onChangeOpen });
  const closeField = useBusinessTimeField({ value: close, onChange: onChangeClose });

  return (
    <XStack testID={testID} width="100%" maxW="100%" minW={0} gap={6} items="center">
      <Input
        testID={openTestID}
        aria-label={openLabel}
        value={openField.displayValue}
        placeholder={dictionary.businessOpenTimePlaceholder}
        placeholderTextColor="muted"
        onChangeText={openField.onChangeText}
        onBlur={openField.onBlur}
        flex={1}
        maxW="100%"
        minW={0}
        minH={44}
        px={10}
        bg="surface"
        color="text"
        fontSize={14}
        borderWidth={1}
        borderColor="borderColor"
        rounded={12}
      />
      <Text color="muted" fontSize={13} shrink={0}>
        –
      </Text>
      <Input
        testID={closeTestID}
        aria-label={closeLabel}
        value={closeField.displayValue}
        placeholder={dictionary.businessCloseTimePlaceholder}
        placeholderTextColor="muted"
        onChangeText={closeField.onChangeText}
        onBlur={closeField.onBlur}
        flex={1}
        maxW="100%"
        minW={0}
        minH={44}
        px={10}
        bg="surface"
        color="text"
        fontSize={14}
        borderWidth={1}
        borderColor="borderColor"
        rounded={12}
      />
    </XStack>
  );
}
