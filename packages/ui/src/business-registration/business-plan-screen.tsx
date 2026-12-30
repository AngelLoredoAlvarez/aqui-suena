import type { BusinessCategory } from "@aqui-suena/api/categories";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessPlanCard } from "@aqui-suena/ui/business-registration/business-plan-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import {
  BUSINESS_BILLING_PERIODS,
  BUSINESS_PLAN_ORDER,
  type BusinessBillingPeriod,
  DEFAULT_BUSINESS_BILLING_PERIOD,
  type PlanId,
  recommendedBusinessPlan,
} from "@aqui-suena/ui/business-registration/plan";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Button, XStack, YStack } from "tamagui";

function planCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "tablet") {
    return 880;
  }

  return variant === "web" ? 1000 : undefined;
}

export function BusinessPlanScreen({
  variant,
  category,
  initialBillingPeriod,
  onBillingPeriodChange,
  onSubmit,
  onCompare,
  tabs,
  onSelectStep,
}: {
  readonly variant: AuthVariant;
  readonly category?: BusinessCategory | null;
  readonly initialBillingPeriod?: BusinessBillingPeriod;
  readonly onBillingPeriodChange?: (period: BusinessBillingPeriod) => void;
  readonly onSubmit?: (selection: {
    readonly planId: PlanId;
    readonly billingPeriod: BusinessBillingPeriod;
  }) => void;
  readonly onCompare?: () => void;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();

  const [billingPeriod, setBillingPeriod] = useState<BusinessBillingPeriod>(
    initialBillingPeriod ?? DEFAULT_BUSINESS_BILLING_PERIOD,
  );

  const recommended = recommendedBusinessPlan(category);
  const stacked = variant === "mobile";

  const changeBillingPeriod = (next: BusinessBillingPeriod): void => {
    if (next === billingPeriod) {
      return;
    }

    setBillingPeriod(next);
    onBillingPeriodChange?.(next);
  };

  const selectPlan = (planId: PlanId): void => {
    onSubmit?.({ planId, billingPeriod });
  };

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-plan-screen"
      step={3}
      stepLabel={dictionary.businessStepPlan}
      tabs={tabs}
      onSelectStep={onSelectStep}
      cardWidth={planCardWidth(variant)}
    >
      <YStack width="100%" gap={12}>
        <FittedText
          text={dictionary.businessPlanTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <XStack
          role="group"
          aria-label={dictionary.businessPlanBillingPeriodLabel}
          width="100%"
          gap={2}
          p={3}
          bg="surface2"
          rounded={999}
        >
          {BUSINESS_BILLING_PERIODS.map((period) => {
            const active = billingPeriod === period;
            const label =
              period === "monthly" ? dictionary.businessPlanMonthly : dictionary.businessPlanAnnual;

            return (
              <Button
                key={period}
                testID={`business-plan-billing-${period}`}
                type="button"
                role="button"
                aria-pressed={active}
                flex={1}
                minH={38}
                px={12}
                borderWidth={0}
                rounded={999}
                bg={active ? "accent" : "transparent"}
                items="center"
                justify="center"
                onPress={() => changeBillingPeriod(period)}
              >
                <FittedText
                  text={label}
                  maxFontSize={13}
                  minFontSize={10}
                  color={active ? "onAccent" : "muted"}
                  fontWeight="700"
                  textAlign="center"
                />
              </Button>
            );
          })}
        </XStack>
        <YStack
          testID="business-plan-cards"
          width="100%"
          gap={12}
          flexDirection={stacked ? "column" : "row"}
          items="stretch"
        >
          {BUSINESS_PLAN_ORDER.map((planId) => (
            <BusinessPlanCard
              key={planId}
              planId={planId}
              billingPeriod={billingPeriod}
              recommended={recommended === planId}
              stacked={stacked}
              dictionary={dictionary}
              onSelect={selectPlan}
            />
          ))}
        </YStack>
        <FittedText
          text={dictionary.businessPlanLegalNotice}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          numberOfLines={4}
          lineHeight={1.35}
          fill={false}
        />
        <Button
          testID="business-plan-compare-open"
          type="button"
          role="button"
          width="100%"
          minH={52}
          px={20}
          bg="surface2"
          borderWidth={1}
          borderColor="borderColor"
          rounded={999}
          flexDirection="row"
          items="center"
          justify="space-between"
          onPress={() => onCompare?.()}
        >
          <XStack flex={1} minW={0}>
            <FittedText
              text={dictionary.businessPlanCompare}
              maxFontSize={14}
              minFontSize={10}
              color="text"
              fontWeight="700"
            />
          </XStack>
          <Icon name="chevron-right" size={20} tone="text" />
        </Button>
      </YStack>
    </BusinessScreenLayout>
  );
}
