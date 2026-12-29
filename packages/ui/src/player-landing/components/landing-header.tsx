import { useLocale } from "@aqui-suena/ui/i18n";
import { AssistantButton } from "@aqui-suena/ui/player-landing/components/header/assistant-button";
import { BrandMark } from "@aqui-suena/ui/player-landing/components/header/brand-mark";
import { IconButton } from "@aqui-suena/ui/player-landing/components/header/icon-button";
import { LanguageButton } from "@aqui-suena/ui/player-landing/components/header/language-button";
import { ThemeToggleButton } from "@aqui-suena/ui/shared/theme-toggle-button";
import { Button, H1, isWeb, XStack, YStack } from "tamagui";

export type LandingHeaderVariant = "mobile" | "tablet" | "web";

export type LandingHeaderProps = {
  variant: LandingHeaderVariant;
  onOpenAssistant?: () => void;
  assistantEnabled?: boolean;
  onOpenMenu?: () => void;
  onOpenSearch?: () => void;
  onOpenHome?: () => void;
  onBack?: () => void;
  showBack?: boolean;
  showSearch?: boolean;
  showThemeToggle?: boolean;
};

export function LandingHeader({
  variant,
  onOpenAssistant,
  assistantEnabled = true,
  onOpenMenu,
  onOpenSearch,
  onOpenHome,
  onBack,
  showBack = false,
  showSearch = true,
  showThemeToggle = true,
}: LandingHeaderProps) {
  const { dictionary } = useLocale();

  if (variant === "mobile") {
    const brandMark = <BrandMark size={26} testID="landing-brand-mark" />;

    const mobileActions = (gap: number, compactLanguage: boolean) => (
      <XStack gap={gap} items="center">
        {showSearch ? (
          <IconButton
            testID="landing-search"
            label={dictionary.searchBusinessesAria}
            icon="search"
            onPress={onOpenSearch}
          />
        ) : null}
        {assistantEnabled ? <AssistantButton compact onPress={onOpenAssistant} /> : null}
        <LanguageButton compact={compactLanguage} />
        {showThemeToggle ? <ThemeToggleButton /> : null}
        <IconButton
          testID="landing-menu"
          label={dictionary.openMenu}
          icon="menu"
          onPress={onOpenMenu}
        />
      </XStack>
    );

    if (onBack !== undefined) {
      return (
        <XStack testID="landing-header" width="100%" height={48} px={12} gap={6} items="center">
          <XStack flex={1} minW={0} gap={6} items="center">
            <IconButton
              testID="landing-back"
              label={dictionary.back}
              icon="chevron-left"
              onPress={onBack}
            />
            {onOpenHome === undefined ? (
              <XStack width={44} height={44} items="center" justify="center">
                {brandMark}
              </XStack>
            ) : (
              <Button
                testID="landing-brand"
                type="button"
                aria-label={dictionary.goHome}
                onPress={onOpenHome}
                width={44}
                height={44}
                p={0}
                bg="transparent"
                borderWidth={0}
                rounded={22}
                items="center"
                justify="center"
              >
                {brandMark}
              </Button>
            )}
          </XStack>
          {mobileActions(6, true)}
        </XStack>
      );
    }

    return (
      <XStack
        testID="landing-header"
        width="100%"
        height={48}
        px={12}
        items="center"
        justify="flex-end"
      >
        {mobileActions(8, false)}
      </XStack>
    );
  }

  const brandGap = variant === "web" ? 10 : 8;
  const brand = (
    <>
      <BrandMark size={variant === "web" ? 32 : 26} testID="landing-brand-mark" />
      <H1 color="text" fontWeight="700" fontSize={variant === "web" ? 22 : 20} m={0}>
        {dictionary.appTitle}
      </H1>
    </>
  );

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
      <XStack items="center" gap={brandGap}>
        {showBack && onBack !== undefined ? (
          <IconButton
            testID="landing-back"
            label={dictionary.back}
            icon="chevron-left"
            onPress={onBack}
          />
        ) : null}
        {onOpenHome === undefined ? (
          brand
        ) : (
          <Button
            testID="landing-brand"
            type="button"
            aria-label={dictionary.goHome}
            onPress={onOpenHome}
            bg="transparent"
            borderWidth={0}
            p={0}
            minH={0}
            flexDirection="row"
            items="center"
            gap={brandGap}
            rounded={8}
          >
            {brand}
          </Button>
        )}
      </XStack>
      <XStack gap={8} items="center">
        {onBack !== undefined && showSearch ? (
          <IconButton
            testID="landing-search"
            label={dictionary.searchBusinessesAria}
            icon="search"
            onPress={onOpenSearch}
          />
        ) : null}
        {assistantEnabled ? <AssistantButton compact={false} onPress={onOpenAssistant} /> : null}
        <LanguageButton />
        {showThemeToggle ? <ThemeToggleButton /> : null}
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

export function LandingHeaderSkeleton() {
  const content = (
    <>
      <XStack flex={1} minW={0} items="center" gap={8}>
        <YStack width={26} height={26} shrink={0} rounded={8} bg="surface2" />
        <YStack width="100%" maxW={118} height={18} rounded={8} bg="surface2" />
      </XStack>
      <XStack items="center" gap={8} shrink={0}>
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
