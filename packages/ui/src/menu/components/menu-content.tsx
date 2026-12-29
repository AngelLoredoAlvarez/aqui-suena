import { useLocale } from "@aqui-suena/ui/i18n";
import { MenuAccountActions } from "@aqui-suena/ui/menu/components/menu-account-actions";
import { MenuLegalLinks } from "@aqui-suena/ui/menu/components/menu-legal-links";
import { MenuLinkRow } from "@aqui-suena/ui/menu/components/menu-link-row";
import { MenuPrimaryAction } from "@aqui-suena/ui/menu/components/menu-primary-action";
import { YStack } from "tamagui";

export type MenuContentProps = {
  readonly authenticated?: boolean;
  readonly onCreateAccount?: () => void;
  readonly onLogin?: () => void;
  readonly onSignOut?: () => void;
  readonly onMyBusinesses?: () => void;
  readonly onDeleteAccount?: () => void;
  readonly onPrivacy?: () => void;
  readonly onTerms?: () => void;
  readonly onReport: () => void;
};

export function MenuContent({
  authenticated = false,
  onCreateAccount,
  onLogin,
  onSignOut,
  onMyBusinesses,
  onDeleteAccount,
  onPrivacy,
  onTerms,
  onReport,
}: MenuContentProps) {
  const { dictionary } = useLocale();

  return (
    <YStack width="100%" gap={8}>
      {authenticated ? (
        <MenuPrimaryAction
          testID="menu-my-businesses"
          titleTestID="menu-my-businesses-title"
          title={dictionary.myBusinesses}
          icon="store"
          onPress={onMyBusinesses}
        />
      ) : (
        <>
          <MenuPrimaryAction
            testID="menu-business"
            titleTestID="menu-business-title"
            title={dictionary.menuBusinessTitle}
            description={dictionary.menuBusinessDescription}
            icon="store"
            onPress={onCreateAccount}
          />
          <MenuLinkRow
            testID="menu-login"
            titleTestID="menu-login-title"
            title={dictionary.menuLoginTitle}
            description={dictionary.menuLoginDescription}
            icon="user"
            onPress={onLogin}
          />
        </>
      )}

      <MenuLegalLinks onPrivacy={onPrivacy} onTerms={onTerms} onReport={onReport} />

      {authenticated ? (
        <MenuAccountActions onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />
      ) : null}
    </YStack>
  );
}
