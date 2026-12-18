import { useLocale } from "@aqui-suena/ui/i18n";
import { useMenuScale } from "@aqui-suena/ui/menu/use-menu-scale";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack, YStack } from "tamagui";

export type MenuContentProps = {
  readonly authenticated?: boolean;
  readonly onCreateAccount?: () => void;
  readonly onLogin?: () => void;
  readonly onSignOut?: () => void;
  readonly onPrivacy?: () => void;
  readonly onTerms?: () => void;
  readonly onReport: () => void;
};

export function MenuContent({
  authenticated = false,
  onCreateAccount,
  onLogin,
  onSignOut,
  onPrivacy,
  onTerms,
  onReport,
}: MenuContentProps) {
  const { dictionary } = useLocale();
  const scale = useMenuScale();
  const titleSize = Math.round(16 * scale);
  const titleMinSize = Math.round(12 * scale);
  const hintSize = Math.round(13 * scale);
  const hintMinSize = Math.max(8, Math.round(9 * scale));
  const legalSize = Math.round(13 * scale);
  const legalMinSize = Math.max(8, Math.round(10 * scale));

  return (
    <YStack width="100%" gap={8}>
      {authenticated ? null : (
        <>
          <Button
            testID="menu-business"
            type="button"
            aria-label={dictionary.menuBusinessTitle}
            onPress={onCreateAccount}
            minH={60}
            px={14}
            gap={12}
            items="center"
            justify="flex-start"
            bg="accent"
            rounded={18}
          >
            <YStack
              width={40}
              height={40}
              shrink={0}
              bg="onAccent"
              rounded={999}
              items="center"
              justify="center"
            >
              <Icon name="store" size={20} tone="accent" />
            </YStack>
            <YStack flex={1} minW={0} items="flex-start" gap={1}>
              <XStack width="100%" minW={0}>
                <FittedText
                  testID="menu-business-title"
                  text={dictionary.menuBusinessTitle}
                  maxFontSize={titleSize}
                  minFontSize={titleMinSize}
                  color="onAccent"
                  fontWeight="700"
                />
              </XStack>
              <XStack width="100%" minW={0} opacity={0.85}>
                <FittedText
                  text={dictionary.menuBusinessDescription}
                  maxFontSize={hintSize}
                  minFontSize={hintMinSize}
                  color="onAccent"
                />
              </XStack>
            </YStack>
            <Icon name="chevron-right" size={18} tone="onAccent" />
          </Button>

          <Button
            testID="menu-login"
            type="button"
            aria-label={dictionary.menuLoginTitle}
            onPress={onLogin}
            minH={48}
            px={0}
            gap={12}
            items="center"
            justify="flex-start"
            bg="transparent"
            borderWidth={0}
            borderBottomWidth={1}
            borderColor="borderColor"
            rounded={0}
          >
            <YStack
              width={40}
              height={40}
              shrink={0}
              bg="surface2"
              rounded={999}
              items="center"
              justify="center"
            >
              <Icon name="user" size={20} tone="accent" />
            </YStack>
            <YStack flex={1} minW={0} items="flex-start" gap={1}>
              <XStack width="100%" minW={0}>
                <FittedText
                  testID="menu-login-title"
                  text={dictionary.menuLoginTitle}
                  maxFontSize={titleSize}
                  minFontSize={titleMinSize}
                  color="text"
                  fontWeight="700"
                />
              </XStack>
              <XStack width="100%" minW={0}>
                <FittedText
                  text={dictionary.menuLoginDescription}
                  maxFontSize={hintSize}
                  minFontSize={hintMinSize}
                  color="muted"
                />
              </XStack>
            </YStack>
            <Icon name="chevron-right" size={18} tone="muted" />
          </Button>
        </>
      )}

      <XStack
        testID="menu-legal-links"
        width="100%"
        flexWrap="wrap"
        justify="center"
        gap={14}
        pt={2}
      >
        <Button
          testID="menu-privacy"
          type="button"
          onPress={onPrivacy}
          minH={28}
          p={0}
          bg="transparent"
          borderWidth={0}
        >
          <FittedText
            text={dictionary.privacyNotice}
            maxFontSize={legalSize}
            minFontSize={legalMinSize}
            color="muted"
            fontWeight="600"
            fill={false}
            textDecorationLine="underline"
          />
        </Button>
        <Button
          testID="menu-terms"
          type="button"
          onPress={onTerms}
          minH={28}
          p={0}
          bg="transparent"
          borderWidth={0}
        >
          <FittedText
            text={dictionary.termsAndConditions}
            maxFontSize={legalSize}
            minFontSize={legalMinSize}
            color="muted"
            fontWeight="600"
            fill={false}
            textDecorationLine="underline"
          />
        </Button>
        <Button
          testID="menu-report"
          type="button"
          onPress={onReport}
          minH={28}
          p={0}
          bg="transparent"
          borderWidth={0}
        >
          <FittedText
            text={dictionary.reportContent}
            maxFontSize={legalSize}
            minFontSize={legalMinSize}
            color="muted"
            fontWeight="600"
            fill={false}
            textDecorationLine="underline"
          />
        </Button>
      </XStack>

      {authenticated ? (
        <Button
          testID="menu-sign-out"
          type="button"
          aria-label={dictionary.menuSignOut}
          onPress={onSignOut}
          width="100%"
          minH={44}
          px={16}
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
            maxFontSize={titleSize}
            minFontSize={titleMinSize}
            color="text"
            fontWeight="700"
            fill={false}
          />
        </Button>
      ) : null}
    </YStack>
  );
}
