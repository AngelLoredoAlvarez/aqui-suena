import { useLocale } from "@aqui-suena/ui/i18n";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack } from "tamagui";

export type MenuAccountActionsProps = {
  readonly onSignOut?: () => void;
  readonly onDeleteAccount?: () => void;
};

export function MenuAccountActions({ onSignOut, onDeleteAccount }: MenuAccountActionsProps) {
  const { dictionary } = useLocale();
  const scale = useMenuScale();
  const size = Math.round(16 * scale);
  const minSize = Math.round(12 * scale);

  return (
    <XStack testID="menu-account-actions" width="100%" gap={8}>
      <Button
        testID="menu-sign-out"
        type="button"
        aria-label={dictionary.menuSignOut}
        onPress={onSignOut}
        flex={1}
        minH={44}
        px={14}
        gap={8}
        items="center"
        justify="center"
        bg="transparent"
        borderWidth={1}
        borderColor="borderColor"
        rounded={999}
      >
        <Icon name="log-out" size={20} tone="text" />
        <FittedText
          text={dictionary.menuSignOut}
          maxFontSize={size}
          minFontSize={minSize}
          color="text"
          fontWeight="700"
          fill={false}
        />
      </Button>
      <Button
        testID="menu-delete-account"
        type="button"
        aria-label={dictionary.menuDeleteAccount}
        onPress={onDeleteAccount}
        flex={1}
        minH={44}
        px={14}
        gap={8}
        items="center"
        justify="center"
        bg="transparent"
        borderWidth={1}
        borderColor="error"
        rounded={999}
      >
        <FittedText
          text={dictionary.menuDeleteAccount}
          maxFontSize={size}
          minFontSize={minSize}
          color="error"
          fontWeight="700"
          fill={false}
        />
      </Button>
    </XStack>
  );
}
