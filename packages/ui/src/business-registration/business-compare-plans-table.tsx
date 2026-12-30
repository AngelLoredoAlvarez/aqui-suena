import { PLAN_OFFERS, type PlanId, type PlanOffer } from "@aqui-suena/api/client/plans";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { formatBusinessPlanPrice } from "@aqui-suena/ui/business-registration/plan";
import type { Dictionary } from "@aqui-suena/ui/i18n";
import { FittedLabel } from "@aqui-suena/ui/shared/fitted-label";
import { XStack, YStack } from "tamagui";

type ComparisonRow =
  | { readonly kind: "section"; readonly id: string; readonly label: string }
  | {
      readonly kind: "row";
      readonly id: string;
      readonly label: string;
      readonly values: Readonly<Record<PlanId, string>>;
    };

function cells(value: (offer: PlanOffer) => string): Record<PlanId, string> {
  return Object.fromEntries(PLAN_OFFERS.map((offer) => [offer.id, value(offer)])) as Record<
    PlanId,
    string
  >;
}

function supportChannel(dictionary: Dictionary, planId: PlanId): string {
  if (planId === "community") {
    return dictionary.businessPlanCompareSupportCommunity;
  }

  if (planId === "trades") {
    return dictionary.businessPlanCompareSupportTrades;
  }

  return dictionary.businessPlanCompareSupportCommerce;
}

function comparisonRows(dictionary: Dictionary): readonly ComparisonRow[] {
  const dash = dictionary.businessPlanCompareNotIncluded;
  const yes = "✓";

  return [
    { kind: "section", id: "usage", label: dictionary.businessPlanCompareUsage },
    {
      kind: "row",
      id: "businesses",
      label: dictionary.businessPlanCompareBusinesses,
      values: cells((offer) => String(offer.maxBusinesses)),
    },
    {
      kind: "row",
      id: "services",
      label: dictionary.businessPlanCompareServices,
      values: cells((offer) => (offer.services > 0 ? String(offer.services) : dash)),
    },
    {
      kind: "row",
      id: "products",
      label: dictionary.businessPlanCompareProducts,
      values: cells((offer) => (offer.products > 0 ? String(offer.products) : dash)),
    },
    { kind: "section", id: "features", label: dictionary.businessPlanCompareFeatures },
    {
      kind: "row",
      id: "contact",
      label: dictionary.businessPlanCompareContact,
      values: cells(() => yes),
    },
    {
      kind: "row",
      id: "workGallery",
      label: dictionary.businessPlanCompareWorkGallery,
      values: cells((offer) => (offer.workEntries > 0 ? String(offer.workEntries) : dash)),
    },
    {
      kind: "row",
      id: "productCatalog",
      label: dictionary.businessPlanCompareProductCatalog,
      values: cells((offer) => (offer.products > 0 ? yes : dash)),
    },
    {
      kind: "row",
      id: "emergency",
      label: dictionary.businessPlanCompareEmergency,
      values: cells((offer) => (offer.id === "trades" ? yes : dash)),
    },
    {
      kind: "row",
      id: "push",
      label: dictionary.businessPlanComparePush,
      values: cells((offer) => (offer.id === "commerce" ? yes : dash)),
    },
    {
      kind: "row",
      id: "spot",
      label: dictionary.businessPlanCompareSpot,
      values: cells((offer) => (offer.id === "commerce" ? yes : dash)),
    },
    { kind: "section", id: "visibility", label: dictionary.businessPlanCompareVisibility },
    {
      kind: "row",
      id: "carousel",
      label: dictionary.businessPlanCompareCarousel,
      values: cells((offer) => String(offer.carouselAppearances)),
    },
    { kind: "section", id: "supportSection", label: dictionary.businessPlanCompareSupport },
    {
      kind: "row",
      id: "support",
      label: dictionary.businessPlanCompareSupportChannel,
      values: cells((offer) => supportChannel(dictionary, offer.id)),
    },
    { kind: "section", id: "stats", label: dictionary.businessPlanCompareStats },
    {
      kind: "row",
      id: "statsContact",
      label: dictionary.businessPlanCompareStatsContact,
      values: cells(() => yes),
    },
    {
      kind: "row",
      id: "statsActions",
      label: dictionary.businessPlanCompareStatsActions,
      values: cells((offer) => (offer.id === "trades" ? yes : dash)),
    },
    {
      kind: "row",
      id: "statsProducts",
      label: dictionary.businessPlanCompareStatsProducts,
      values: cells((offer) => (offer.id === "commerce" ? yes : dash)),
    },
    { kind: "section", id: "billing", label: dictionary.businessPlanCompareBilling },
    {
      kind: "row",
      id: "annualPrice",
      label: dictionary.businessPlanCompareAnnualPrice,
      values: cells((offer) =>
        offer.priceAnnual === 0
          ? dictionary.businessPlanFreePrice
          : formatBusinessPlanPrice(offer.priceAnnual),
      ),
    },
    {
      kind: "row",
      id: "receipt",
      label: dictionary.businessPlanCompareReceipt,
      values: cells((offer) => (offer.id === "community" ? dash : yes)),
    },
  ];
}

export function BusinessComparePlansTable({
  variant,
  dictionary,
}: {
  readonly variant: AuthVariant;
  readonly dictionary: Dictionary;
}) {
  const compact = variant === "mobile";
  const fontSize = compact ? 12 : 14;
  const minFontSize = compact ? 9 : 10;
  const labelFlex = compact ? 1.5 : 2;
  const cellPaddingX = compact ? 3 : 4;
  const rows = comparisonRows(dictionary);

  return (
    <YStack width="100%" gap={0}>
      <XStack width="100%" gap={4} items="stretch">
        <YStack testID="business-plan-compare-header-label" flex={labelFlex} minW={0} />
        {PLAN_OFFERS.map((offer) => {
          const name = dictionary.businessPlanName(offer.id);

          return (
            <YStack key={offer.id} flex={1} minW={0} px={cellPaddingX} py={8}>
              <FittedLabel
                testID={`business-plan-compare-header-${offer.id}`}
                text={name}
                maxFontSize={fontSize}
                minFontSize={minFontSize}
                color="text"
                fontWeight="700"
                numberOfLines={name.includes(" ") ? 2 : 1}
                lineHeight={1.3}
              />
            </YStack>
          );
        })}
      </XStack>
      {rows.map((row) =>
        row.kind === "section" ? (
          <YStack key={row.id} width="100%" pt={14} pb={6}>
            <FittedLabel
              text={row.label}
              maxFontSize={fontSize}
              minFontSize={minFontSize}
              color="accent"
              fontWeight="700"
              numberOfLines={2}
              lineHeight={1.3}
            />
          </YStack>
        ) : (
          <XStack
            key={row.id}
            testID={`business-plan-compare-row-${row.id}`}
            width="100%"
            gap={4}
            items="stretch"
            borderBottomWidth={1}
            borderColor="borderColor"
          >
            <YStack flex={labelFlex} minW={0} px={cellPaddingX} py={8}>
              <FittedLabel
                text={row.label}
                maxFontSize={fontSize}
                minFontSize={minFontSize}
                color="muted"
                numberOfLines={3}
                lineHeight={1.3}
              />
            </YStack>
            {PLAN_OFFERS.map((offer) => (
              <YStack key={offer.id} flex={1} minW={0} px={cellPaddingX} py={8}>
                <FittedLabel
                  testID={`business-plan-compare-${row.id}-${offer.id}`}
                  text={row.values[offer.id]}
                  maxFontSize={fontSize}
                  minFontSize={minFontSize}
                  color="text"
                  numberOfLines={3}
                  lineHeight={1.3}
                />
              </YStack>
            ))}
          </XStack>
        ),
      )}
    </YStack>
  );
}
