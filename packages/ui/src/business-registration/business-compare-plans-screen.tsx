import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessComparePlansTable } from "@aqui-suena/ui/business-registration/business-compare-plans-table";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { YStack } from "tamagui";

function compareCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "tablet") {
    return 880;
  }

  return variant === "web" ? 900 : undefined;
}

export function BusinessComparePlansScreen({ variant }: { readonly variant: AuthVariant }) {
  const { dictionary } = useLocale();

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={compareCardWidth(variant)}
      testID="business-plan-compare-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedText
          testID="business-plan-compare-title"
          text={dictionary.businessPlanCompareTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <BusinessComparePlansTable variant={variant} dictionary={dictionary} />
      </YStack>
    </AuthScreenLayout>
  );
}
