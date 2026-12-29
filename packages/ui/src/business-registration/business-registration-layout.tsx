import type { LayoutVariant } from "@aqui-suena/config/breakpoints";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import type { ReactNode } from "react";
import { Text, XStack, YStack } from "tamagui";

export function businessCardWidth(variant: LayoutVariant): number | undefined {
  if (variant === "tablet") {
    return 600;
  }

  return variant === "web" ? 560 : undefined;
}

export function BusinessScreenLayout({
  variant,
  testID,
  step,
  stepLabel,
  children,
}: {
  variant: LayoutVariant;
  testID: string;
  step: number;
  stepLabel: string;
  children: ReactNode;
}) {
  const { dictionary } = useLocale();

  return (
    <AuthScreenLayout variant={variant} cardWidth={businessCardWidth(variant)} testID={testID}>
      <YStack width="100%" gap={variant === "mobile" ? 10 : 8}>
        <XStack width="100%" items="center" justify="space-between" gap={8}>
          <FittedText
            text={dictionary.businessRegistrationTitle}
            maxFontSize={18}
            minFontSize={14}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <Text color="muted" fontSize={13}>
            {dictionary.businessStepLabel(step, stepLabel)}
          </Text>
        </XStack>
        <XStack width="100%" gap={6}>
          {[1, 2, 3, 4].map((bar) => (
            <YStack
              key={bar}
              flex={1}
              height={4}
              rounded={9}
              bg={bar <= step ? "accent" : "borderColor"}
            />
          ))}
        </XStack>
        {children}
      </YStack>
    </AuthScreenLayout>
  );
}
