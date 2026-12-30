import { BusinessCountryCodePopover } from "@aqui-suena/ui/business-registration/business-country-code-popover";
import {
  formatPhoneMask,
  sanitizePhoneInput,
} from "@aqui-suena/ui/business-registration/rules/input-masks";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { Input, Text, XStack, YStack } from "tamagui";

export function BusinessPhoneField({
  testID,
  label,
  value,
  countryIso,
  onChangeText,
  onChangeCountry,
  error,
}: {
  readonly testID: string;
  readonly label: string;
  readonly value: string;
  readonly countryIso: string;
  readonly onChangeText: (value: string) => void;
  readonly onChangeCountry: (iso: string) => void;
  readonly error?: string | null;
}) {
  return (
    <YStack width="100%" gap={4} minW={0}>
      <FittedLabel text={label} />
      <XStack width="100%" gap={6} items="center">
        <BusinessCountryCodePopover
          testID={testID}
          selectedIso={countryIso}
          onSelect={onChangeCountry}
        />
        <Input
          testID={testID}
          aria-label={label}
          aria-invalid={error ? "true" : undefined}
          value={formatPhoneMask(value)}
          onChangeText={(next) => onChangeText(sanitizePhoneInput(next))}
          keyboardType="phone-pad"
          flex={1}
          minW={0}
          minH={48}
          px={14}
          bg="surface2"
          color="text"
          fontSize={15}
          borderWidth={1}
          borderColor={error ? "error" : "borderColor"}
          rounded={14}
        />
      </XStack>
      {error ? (
        <Text color="error" fontSize={12}>
          {error}
        </Text>
      ) : null}
    </YStack>
  );
}
