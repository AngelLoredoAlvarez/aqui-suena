import type { AuthOAuthError, AuthOAuthProvider } from "@aqui-suena/ui/auth/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useEffect, useRef, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Button, isWeb, type TamaguiElement, Text, XStack, YStack } from "tamagui";

type SocialProvider = {
  id: AuthOAuthProvider;
  badge: string;
  label: (dictionary: ReturnType<typeof useLocale>["dictionary"]) => string;
  onPress?: () => void;
};

// Temporary until the Facebook OAuth provider is configured in Supabase.
const temporarilyDisabledProviders: readonly AuthOAuthProvider[] = ["facebook"];

export function socialAuthErrorMessage(
  error: AuthOAuthError | null | undefined,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (error === "too-many-attempts") {
    return dictionary.tooManyAttempts;
  }

  if (error === "unknown") {
    return dictionary.authGenericError;
  }

  return null;
}

export function SocialAuthButtons({
  onGoogle,
  onFacebook,
  loading = null,
  layout = "stack",
}: {
  onGoogle?: () => void;
  onFacebook?: () => void;
  loading?: AuthOAuthProvider | null;
  layout?: "stack" | "grid";
}) {
  const { dictionary } = useLocale();
  const buttonRef = useRef<TamaguiElement>(null);
  const [buttonWidth, setButtonWidth] = useState<number>();

  const labelAvailableWidth =
    buttonWidth === undefined ? undefined : Math.max(0, buttonWidth - 24 - 10 - 20);

  useEffect(() => {
    if (!isWeb) {
      return;
    }

    const node = buttonRef.current;

    if (!node || !("getBoundingClientRect" in node)) {
      return;
    }

    const element = node as unknown as HTMLElement;
    const update = (): void => {
      const width = element.getBoundingClientRect().width;

      if (width > 0) {
        setButtonWidth(width);
      }
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const providers: readonly SocialProvider[] = [
    {
      id: "google",
      badge: "G",
      label: (value) => value.continueWithGoogle,
      onPress: onGoogle,
    },
    {
      id: "facebook",
      badge: "f",
      label: (value) => value.continueWithFacebook,
      onPress: onFacebook,
    },
  ];

  const content = providers.map((provider) => {
    const disabled = loading !== null || temporarilyDisabledProviders.includes(provider.id);

    return (
      <Button
        key={provider.id}
        ref={buttonRef}
        testID={`auth-social-${provider.id}`}
        type="button"
        aria-label={provider.label(dictionary)}
        aria-disabled={disabled || undefined}
        aria-busy={provider.id === loading || undefined}
        disabled={disabled}
        onPress={disabled ? undefined : provider.onPress}
        {...(isWeb
          ? {}
          : {
              onLayout: (event: LayoutChangeEvent) =>
                setButtonWidth(event.nativeEvent.layout.width),
            })}
        flex={layout === "grid" ? 1 : undefined}
        width={layout === "grid" ? undefined : "100%"}
        minH={48}
        px={10}
        gap={10}
        justify="center"
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={999}
        opacity={disabled ? 0.5 : 1}
      >
        <XStack
          width={24}
          height={24}
          shrink={0}
          bg="surface2"
          rounded={999}
          items="center"
          justify="center"
        >
          <Text color="text" fontWeight="700" fontSize={13}>
            {provider.badge}
          </Text>
        </XStack>
        <FittedText
          text={provider.label(dictionary)}
          maxFontSize={15}
          minFontSize={10}
          color="text"
          fontWeight="600"
          fill={false}
          availableWidth={labelAvailableWidth}
        />
      </Button>
    );
  });

  if (layout === "grid") {
    return (
      <XStack width="100%" gap={10}>
        {content}
      </XStack>
    );
  }

  return (
    <YStack width="100%" gap={10}>
      {content}
    </YStack>
  );
}
