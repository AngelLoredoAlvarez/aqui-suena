import { type PlanId, planOffer } from "@aqui-suena/api/client/plans";
import {
  type BusinessBillingPeriod,
  formatBusinessPlanPrice,
} from "@aqui-suena/ui/business-registration/plan";
import type { Dictionary } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, Text, XStack, YStack } from "tamagui";

function planFeatures(planId: PlanId, dictionary: Dictionary): readonly string[] {
  const offer = planOffer(planId);

  if (planId === "community") {
    return [
      dictionary.businessPlanFeatureBusinesses(offer.maxBusinesses),
      dictionary.businessPlanFeatureFlyerCooldown(offer.flyerCooldownDays),
      dictionary.businessPlanFeatureContact,
      dictionary.businessPlanFeatureBasicStats,
    ];
  }

  if (planId === "trades") {
    return [
      dictionary.businessPlanFeatureBusinesses(offer.maxBusinesses),
      dictionary.businessPlanFeatureServices(offer.services),
      dictionary.businessPlanFeatureWorkGallery(offer.workEntries, offer.workPhotosPerEntry),
      dictionary.businessPlanFeatureEmergency,
      dictionary.businessPlanFeaturePrioritySupport,
    ];
  }

  return [
    dictionary.businessPlanFeatureBusinesses(offer.maxBusinesses),
    dictionary.businessPlanFeatureProducts(offer.products, offer.photosPerProduct),
    dictionary.businessPlanFeatureFeaturedProduct,
    dictionary.businessPlanFeatureAdvancedStats,
    dictionary.businessPlanFeaturePush,
    dictionary.businessPlanFeatureSpot,
    dictionary.businessPlanFeatureDedicatedSupport,
  ];
}

export function BusinessPlanCard({
  planId,
  billingPeriod,
  recommended,
  stacked,
  dictionary,
  onSelect,
}: {
  readonly planId: PlanId;
  readonly billingPeriod: BusinessBillingPeriod;
  readonly recommended: boolean;
  readonly stacked: boolean;
  readonly dictionary: Dictionary;
  readonly onSelect: (planId: PlanId) => void;
}) {
  const offer = planOffer(planId);
  const isFree = offer.priceAnnual === 0 && offer.priceMonthly === 0;
  const annual = billingPeriod === "annual";

  const price = isFree
    ? dictionary.businessPlanFreePrice
    : formatBusinessPlanPrice(annual ? offer.priceAnnual : offer.priceMonthly);

  let pricePeriod: string | null = null;

  if (!isFree) {
    pricePeriod = annual
      ? dictionary.businessPlanPricePerYear
      : dictionary.businessPlanPricePerMonth;
  }

  const monthlyAmount = formatBusinessPlanPrice(offer.priceMonthly);

  const ctaLabel =
    planId === "community"
      ? dictionary.businessPlanStartFree
      : dictionary.businessPlanChoose(dictionary.businessPlanName(planId));

  return (
    <YStack
      testID={`business-plan-card-${planId}`}
      flex={stacked ? undefined : 1}
      gap={10}
      p={16}
      bg="surface"
      borderWidth={2}
      borderColor={recommended ? "accent" : "borderColor"}
      rounded={24}
      minW={0}
    >
      {recommended ? (
        <YStack self="flex-start" bg="accent" px={10} py={4} rounded={999}>
          <FittedText
            testID={`business-plan-recommended-${planId}`}
            text={dictionary.businessPlanRecommended}
            maxFontSize={12}
            minFontSize={9}
            color="onAccent"
            fontWeight="700"
            fill={false}
          />
        </YStack>
      ) : null}
      {!recommended && !stacked ? <YStack height={26} /> : null}
      <FittedText
        testID={`business-plan-name-${planId}`}
        text={dictionary.businessPlanName(planId)}
        maxFontSize={20}
        minFontSize={14}
        color="text"
        fontWeight="700"
        fill={false}
      />
      <FittedText
        testID={`business-plan-audience-${planId}`}
        text={dictionary.businessPlanAudience(planId)}
        maxFontSize={13}
        minFontSize={10}
        color="muted"
        numberOfLines={3}
        lineHeight={1.35}
        fill={false}
      />
      <XStack width="100%" minW={0} items="baseline" gap={4}>
        <FittedText
          testID={`business-plan-price-${planId}`}
          text={price}
          maxFontSize={30}
          minFontSize={18}
          color="text"
          fontWeight="700"
          numberOfLines={1}
          fill={false}
        />
        {pricePeriod === null ? null : (
          <FittedText
            testID={`business-plan-period-${planId}`}
            text={pricePeriod}
            maxFontSize={14}
            minFontSize={10}
            color="muted"
            numberOfLines={1}
            fill={false}
          />
        )}
      </XStack>
      {isFree ? (
        <FittedText
          text={`${dictionary.businessPlanNoCard}${dictionary.businessPlanNoCost}`}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          numberOfLines={2}
          lineHeight={1.35}
          fill={false}
        />
      ) : null}
      {!isFree && annual ? (
        <FittedText
          text={`${dictionary.businessPlanMonthlyEquivalent(monthlyAmount)} · ${dictionary.businessPlanAnnualSavings}`}
          maxFontSize={13}
          minFontSize={10}
          color="muted"
          numberOfLines={2}
          lineHeight={1.35}
          fill={false}
        >
          <Text color="muted">{dictionary.businessPlanMonthlyEquivalent(monthlyAmount)}</Text>
          {" · "}
          <Text color="ok" fontWeight="700">
            {dictionary.businessPlanAnnualSavings}
          </Text>
        </FittedText>
      ) : null}
      {!isFree ? (
        <FittedText
          text={dictionary.businessPlanVatIncluded}
          maxFontSize={12}
          minFontSize={9}
          color="muted"
          numberOfLines={2}
          lineHeight={1.35}
          fill={false}
        />
      ) : null}
      <YStack testID={`business-plan-features-${planId}`} gap={8}>
        {planFeatures(planId, dictionary).map((feature) => (
          <XStack key={feature} items="flex-start" gap={8}>
            <YStack shrink={0}>
              <Icon name="check" size={18} tone="ok" />
            </YStack>
            <FittedText
              text={feature}
              maxFontSize={13}
              minFontSize={10}
              color="text"
              numberOfLines={3}
              lineHeight={1.35}
            />
          </XStack>
        ))}
      </YStack>
      <Button
        testID={`business-plan-cta-${planId}`}
        type="button"
        role="button"
        width="100%"
        minH={52}
        mt="auto"
        px={16}
        rounded={999}
        borderWidth={0}
        bg={recommended ? "accent" : "surface2"}
        items="center"
        justify="center"
        onPress={() => onSelect(planId)}
      >
        <FittedText
          text={ctaLabel}
          maxFontSize={15}
          minFontSize={11}
          color={recommended ? "onAccent" : "text"}
          fontWeight="700"
          textAlign="center"
        />
      </Button>
    </YStack>
  );
}
