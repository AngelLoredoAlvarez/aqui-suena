import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Text, XStack } from "tamagui";

export function AuthLegalNotice({
  onTerms,
  onPrivacy,
}: {
  onTerms?: () => void;
  onPrivacy?: () => void;
}) {
  const { dictionary } = useLocale();
  const legalText = `${dictionary.authTermsPrefix}${dictionary.termsAndConditions}${dictionary.authTermsConjunction}${dictionary.privacyNotice}${dictionary.authTermsSuffix}`;

  return (
    <XStack width="100%" minW={0}>
      <FittedText
        testID="auth-legal-notice"
        text={legalText}
        maxFontSize={12}
        minFontSize={10}
        color="muted"
        textAlign="center"
      >
        {dictionary.authTermsPrefix}
        <Text
          role="link"
          color="accent"
          fontWeight="700"
          textDecorationLine="underline"
          onPress={onTerms}
        >
          {dictionary.termsAndConditions}
        </Text>
        {dictionary.authTermsConjunction}
        <Text
          role="link"
          color="accent"
          fontWeight="700"
          textDecorationLine="underline"
          onPress={onPrivacy}
        >
          {dictionary.privacyNotice}
        </Text>
        {dictionary.authTermsSuffix}
      </FittedText>
    </XStack>
  );
}
