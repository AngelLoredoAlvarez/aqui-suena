import { useLocale } from "@aqui-suena/ui/i18n";
import { AssistantButton } from "@aqui-suena/ui/player-landing/components/header/assistant-button";
import { BrandMark } from "@aqui-suena/ui/player-landing/components/header/brand-mark";
import { IconButton } from "@aqui-suena/ui/player-landing/components/header/icon-button";
import { LanguageButton } from "@aqui-suena/ui/player-landing/components/header/language-button";
import { ThemeToggleButton } from "@aqui-suena/ui/shared/theme-toggle-button";
import { Button, H1, isWeb, Text, XStack, YStack } from "tamagui";

export type LandingHeaderVariant = "mobile" | "tablet" | "web";

export type LandingHeaderProps = {
  variant: LandingHeaderVariant;
  onOpenAssistant?: () => void;
  assistantEnabled?: boolean;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenMyBusinesses?: () => void;
  onBack?: () => void;
};

export function LandingHeader({
  variant,
  onOpenAssistant,
  assistantEnabled = true,
  onOpenMenu,
  onOpenSearch,
  onOpenMyBusinesses,
  onBack,
}: LandingHeaderProps) {
  const { dictionary } = useLocale();

  if (variant === "mobile") {
    if (onBack !== undefined) {
      return (
        <XStack testID="landing-header" width="100%" height={48} px={12} gap={8} items="center">
          <XStack flex={1} minW={0} gap={10} items="center">
            <IconButton
              testID="landing-back"
              label={dictionary.back}
              icon="chevron-left"
              onPress={onBack}
            />
            <H1 color="text" fontWeight="700" fontSize={20} m={0} numberOfLines={1}>
              {dictionary.appTitle}
            </H1>
          </XStack>
          <LanguageButton />
          <ThemeToggleButton />
          <IconButton
            testID="landing-menu"
            label={dictionary.openMenu}
            icon="menu"
            onPress={onOpenMenu}
          />
        </XStack>
      );
    }

    return (
      <XStack
        testID="landing-header"
        width="100%"
        height={48}
        px={12}
        gap={8}
        items="center"
        justify="space-between"
      >
        <IconButton
          testID="landing-search"
          label={dictionary.searchBusinessesAria}
          icon="search"
          onPress={onOpenSearch}
        />
        <XStack gap={8} items="center">
          {assistantEnabled ? <AssistantButton compact onPress={onOpenAssistant} /> : null}
          <LanguageButton />
          <ThemeToggleButton />
          <IconButton
            testID="landing-menu"
            label={dictionary.openMenu}
            icon="menu"
            onPress={onOpenMenu}
          />
        </XStack>
      </XStack>
    );
  }

  return (
    <XStack
      testID="landing-header"
      width="100%"
      height={variant === "web" ? 64 : 48}
      px={variant === "web" ? 24 : 12}
      items="center"
      justify="space-between"
      borderBottomWidth={variant === "web" ? 1 : 0}
      borderColor="borderColor"
    >
      <XStack items="center" gap={variant === "web" ? 10 : 8}>
        <BrandMark size={variant === "web" ? 32 : 26} testID="landing-brand-mark" />
        <H1 color="text" fontWeight="700" fontSize={variant === "web" ? 22 : 20} m={0}>
          {dictionary.appTitle}
        </H1>
      </XStack>
      <XStack gap={8} items="center">
        {assistantEnabled ? <AssistantButton compact={false} onPress={onOpenAssistant} /> : null}
        <LanguageButton />
        <ThemeToggleButton />
        {variant === "web" ? (
          <Button
            testID="landing-my-businesses"
            type="button"
            aria-label={dictionary.myBusinesses}
            onPress={onOpenMyBusinesses}
            height={44}
            px={18}
            bg="accent"
            rounded={999}
          >
            <Text color="onAccent" fontWeight="700" fontSize={14}>
              {dictionary.myBusinesses}
            </Text>
          </Button>
        ) : (
          <IconButton
            testID="landing-menu"
            label={dictionary.openMenu}
            icon="menu"
            onPress={onOpenMenu}
          />
        )}
      </XStack>
    </XStack>
  );
}

export function LandingHeaderSkeleton() {
  const content = (
    <>
      <XStack items="center" gap={8}>
        <YStack width={26} height={26} rounded={8} bg="surface2" />
        <YStack width={118} height={18} rounded={8} bg="surface2" />
      </XStack>
      <XStack items="center" gap={8}>
        <YStack width={44} height={44} rounded={999} bg="surface2" />
        <YStack width={76} height={44} rounded={999} bg="surface2" />
      </XStack>
    </>
  );

  if (isWeb) {
    return (
      <XStack
        testID="landing-header-loading"
        className="landing-header-skeleton"
        width="100%"
        items="center"
        justify="space-between"
      >
        {content}
      </XStack>
    );
  }

  return (
    <XStack
      testID="landing-header-loading"
      width="100%"
      height={48}
      px={12}
      items="center"
      justify="space-between"
    >
      {content}
    </XStack>
  );
}
