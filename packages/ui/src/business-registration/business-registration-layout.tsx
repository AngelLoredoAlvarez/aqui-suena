import type { LayoutVariant } from "@aqui-suena/config/breakpoints";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import type { ReactNode } from "react";
import { Button, XStack, YStack } from "tamagui";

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
  tabs,
  onSelectStep,
  cardWidth,
  children,
}: {
  variant: LayoutVariant;
  testID: string;
  step: number;
  stepLabel: string;
  tabs?: readonly BusinessRegistrationStepTab[];
  onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
  cardWidth?: number;
  children: ReactNode;
}) {
  const { dictionary } = useLocale();

  const tabLabel = (tab: BusinessRegistrationStepTab): string => {
    if (tab.id === "category") {
      return dictionary.businessStepCategory;
    }

    if (tab.id === "subcategory") {
      return tab.subcategoryCategory === "professional"
        ? dictionary.businessStepProfessional
        : dictionary.businessStepTrade;
    }

    if (tab.id === "details") {
      return dictionary.businessStepBusiness;
    }

    if (tab.id === "flyer") {
      return dictionary.businessStepFlyer;
    }

    if (tab.id === "spot") {
      return dictionary.businessStepSpot;
    }

    if (tab.id === "catalog") {
      if (tab.catalogKind === "products") {
        return dictionary.businessStepProducts;
      }

      return tab.catalogKind === "professional-services"
        ? dictionary.businessStepProfessional
        : dictionary.businessStepServices;
    }

    return tab.id === "plan" ? dictionary.businessStepPlan : dictionary.businessStepPublish;
  };

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={cardWidth ?? businessCardWidth(variant)}
      testID={testID}
    >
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
          <FittedText
            text={dictionary.businessStepLabel(step, stepLabel)}
            maxFontSize={13}
            minFontSize={9}
            color="muted"
            textAlign="right"
            fill={false}
          />
        </XStack>
        {tabs !== undefined && tabs.length > 0 ? (
          <XStack width="100%" gap={6} role="tablist">
            {tabs.map((tab) => {
              const interactive = tab.enabled && !tab.current;

              return (
                <Button
                  key={tab.id}
                  testID={`business-step-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={tab.current}
                  aria-disabled={tab.enabled ? undefined : true}
                  disabled={!tab.enabled}
                  flex={1}
                  minW={0}
                  p={0}
                  gap={4}
                  bg="transparent"
                  borderWidth={0}
                  flexDirection="column"
                  items="stretch"
                  justify="flex-start"
                  opacity={tab.enabled ? 1 : 0.5}
                  onPress={interactive ? () => onSelectStep?.(tab) : undefined}
                >
                  <YStack
                    width="100%"
                    height={4}
                    rounded={9}
                    bg={tab.current || tab.completed ? "accent" : "borderColor"}
                  />
                  <XStack width="100%" minW={0}>
                    <FittedText
                      text={tabLabel(tab)}
                      maxFontSize={12}
                      minFontSize={9}
                      color={tab.current || tab.completed ? "text" : "muted"}
                      fontWeight={tab.current || tab.completed ? "700" : "400"}
                    />
                  </XStack>
                </Button>
              );
            })}
          </XStack>
        ) : (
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
        )}
        {children}
      </YStack>
    </AuthScreenLayout>
  );
}
