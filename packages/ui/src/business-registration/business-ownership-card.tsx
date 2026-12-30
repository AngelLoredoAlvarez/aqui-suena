import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Text, YStack } from "tamagui";

export function BusinessOwnershipCard({
  testID,
  label,
  checked,
  onToggle,
  error,
  onTerms,
  onPrivacy,
  legalTestID,
}: {
  readonly testID: string;
  readonly label: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
  readonly error?: string | null;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
  readonly legalTestID?: string;
}) {
  const { dictionary } = useLocale();

  const legalCopy = `${dictionary.businessLegalSeePrefix}${dictionary.termsAndConditions}${dictionary.businessLegalConjunction}${dictionary.privacyNotice}${dictionary.businessLegalSuffix}`;

  return (
    <YStack
      width="100%"
      gap={6}
      p={12}
      bg="surface2"
      rounded={16}
      borderWidth={1}
      borderColor={error ? "error" : "surface2"}
    >
      <BusinessCheckbox
        testID={testID}
        label={label}
        checked={checked}
        onToggle={onToggle}
        align="flex-start"
        error={error}
      />
      <YStack width="100%" pl={34}>
        <FittedText
          testID={legalTestID}
          text={legalCopy}
          maxFontSize={12}
          minFontSize={9}
          color="muted"
          numberOfLines={3}
          lineHeight={1.5}
          fill={false}
        >
          {dictionary.businessLegalSeePrefix}
          <Text
            role="link"
            color="accent"
            fontWeight="700"
            textDecorationLine="underline"
            onPress={onTerms}
          >
            {dictionary.termsAndConditions}
          </Text>
          {dictionary.businessLegalConjunction}
          <Text
            role="link"
            color="accent"
            fontWeight="700"
            textDecorationLine="underline"
            onPress={onPrivacy}
          >
            {dictionary.privacyNotice}
          </Text>
          {dictionary.businessLegalSuffix}
        </FittedText>
      </YStack>
    </YStack>
  );
}
