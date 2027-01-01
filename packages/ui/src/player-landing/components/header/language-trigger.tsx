import type { Dictionary, SupportedLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { Button, Text } from "tamagui";

export function LanguageTrigger({
  compact,
  locale,
  dictionary,
  open,
  onPress,
}: {
  compact: boolean;
  locale: SupportedLocale;
  dictionary: Dictionary;
  open: boolean;
  onPress?: () => void;
}) {
  return (
    <Button
      testID="landing-language"
      type="button"
      aria-label={`${dictionary.languageLabel}: ${locale.toUpperCase()}. ${dictionary.changeLanguage}`}
      aria-haspopup="menu"
      aria-expanded={open}
      onPress={onPress}
      height={44}
      px={12}
      gap={compact ? 0 : 6}
      items="center"
      bg="surface2"
      rounded={999}
    >
      {compact ? null : <Icon name="globe" size={20} tone="text" />}
      <Text color="text" fontWeight="700" fontSize={14}>
        {locale.toUpperCase()}
      </Text>
      {compact ? null : <Icon name="chevron-down" size={14} tone="muted" />}
    </Button>
  );
}
