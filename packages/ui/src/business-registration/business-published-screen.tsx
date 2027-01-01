import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Text, YStack } from "tamagui";

function publishedCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "web") {
    return 560;
  }

  return variant === "tablet" ? 600 : undefined;
}

export function BusinessPublishedScreen({
  variant,
  onViewBusiness,
}: {
  readonly variant: AuthVariant;
  readonly onViewBusiness?: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={publishedCardWidth(variant)}
      testID="business-published-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedText
          text={dictionary.businessPublishedTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <YStack width="100%" items="center" gap={12} py={12}>
          <YStack
            width={72}
            height={72}
            rounded={999}
            bg="surface2"
            items="center"
            justify="center"
          >
            <Icon name="check" size={36} tone="ok" />
          </YStack>
          <FittedText
            text={dictionary.businessPublishedHeading}
            maxFontSize={22}
            minFontSize={15}
            color="text"
            fontWeight="700"
            textAlign="center"
          />
          <Text color="muted" fontSize={14} style={{ textAlign: "center" }}>
            {dictionary.businessPublishedBody}
          </Text>
        </YStack>
        <BusinessContinueButton
          testID="business-published-view"
          label={dictionary.businessPublishedViewBusiness}
          onPress={onViewBusiness}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
