import { useLocale } from "@aqui-suena/ui/i18n";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack } from "tamagui";

export type MenuLegalLinksProps = {
  readonly onPrivacy?: () => void;
  readonly onTerms?: () => void;
  readonly onReport: () => void;
};

function LegalLink({
  testID,
  label,
  onPress,
}: {
  readonly testID: string;
  readonly label: string;
  readonly onPress?: () => void;
}) {
  const scale = useMenuScale();
  const size = Math.round(13 * scale);
  const minSize = Math.max(8, Math.round(10 * scale));

  return (
    <Button
      testID={testID}
      type="button"
      onPress={onPress}
      minH={28}
      p={0}
      bg="transparent"
      borderWidth={0}
    >
      <FittedText
        text={label}
        maxFontSize={size}
        minFontSize={minSize}
        color="muted"
        fontWeight="600"
        fill={false}
        textDecorationLine="underline"
      />
    </Button>
  );
}

export function MenuLegalLinks({ onPrivacy, onTerms, onReport }: MenuLegalLinksProps) {
  const { dictionary } = useLocale();

  return (
    <XStack testID="menu-legal-links" width="100%" flexWrap="wrap" justify="center" gap={14} pt={2}>
      <LegalLink testID="menu-privacy" label={dictionary.privacyNotice} onPress={onPrivacy} />
      <LegalLink testID="menu-terms" label={dictionary.termsAndConditions} onPress={onTerms} />
      <LegalLink testID="menu-report" label={dictionary.reportContent} onPress={onReport} />
    </XStack>
  );
}
