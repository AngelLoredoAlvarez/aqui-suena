import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import {
  BUSINESS_DELIVERY_CONDITIONS,
  type BusinessDeliveryCondition,
  type BusinessDeliveryPricing,
} from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Button, Text, XStack, YStack } from "tamagui";

export function BusinessDeliveryOptions({
  pricing,
  conditions,
  otherCondition,
  onChange,
  conditionsError,
}: {
  readonly pricing: BusinessDeliveryPricing;
  readonly conditions: readonly BusinessDeliveryCondition[];
  readonly otherCondition: string;
  readonly onChange: (patch: {
    readonly deliveryPricing?: BusinessDeliveryPricing;
    readonly deliveryConditions?: readonly BusinessDeliveryCondition[];
    readonly deliveryConditionOther?: string;
  }) => void;
  readonly conditionsError?: string | null;
}) {
  const { dictionary } = useLocale();

  const conditionLabel = (condition: BusinessDeliveryCondition): string => {
    switch (condition) {
      case "distance":
        return dictionary.businessDeliveryConditionDistance;
      case "zone":
        return dictionary.businessDeliveryConditionZone;
      case "minimum-order":
        return dictionary.businessDeliveryConditionMinimumOrder;
      case "schedule":
        return dictionary.businessDeliveryConditionSchedule;
      case "other":
        return dictionary.businessDeliveryConditionOther;
    }
  };

  const toggleCondition = (condition: BusinessDeliveryCondition): void => {
    const next = conditions.includes(condition)
      ? conditions.filter((item) => item !== condition)
      : [...conditions, condition];

    onChange({ deliveryConditions: next });
  };

  return (
    <YStack
      testID="business-delivery-options"
      width="100%"
      gap={8}
      p={12}
      bg="surface2"
      rounded={16}
      borderWidth={1}
      borderColor="borderColor"
    >
      <Text color="text" fontSize={13} fontWeight="700">
        {dictionary.businessDeliveryPricingLabel}
      </Text>
      <XStack width="100%" gap={8} role="radiogroup">
        {(["free", "paid"] as const).map((option) => {
          const selected = pricing === option;

          return (
            <Button
              key={option}
              testID={`business-delivery-pricing-${option}`}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={
                option === "free"
                  ? dictionary.businessDeliveryFree
                  : dictionary.businessDeliveryPaid
              }
              flex={1}
              minH={44}
              px={10}
              bg={selected ? "accent" : "surface"}
              borderWidth={1}
              borderColor={selected ? "accent" : "borderColor"}
              rounded={12}
              items="center"
              justify="center"
              onPress={() => onChange({ deliveryPricing: option })}
            >
              <Text color={selected ? "onAccent" : "text"} fontSize={12} fontWeight="700">
                {option === "free"
                  ? dictionary.businessDeliveryFree
                  : dictionary.businessDeliveryPaid}
              </Text>
            </Button>
          );
        })}
      </XStack>
      {pricing === "paid" ? (
        <YStack width="100%" gap={6}>
          <Text color="text" fontSize={13} fontWeight="700">
            {dictionary.businessDeliveryConditionsLabel}
          </Text>
          {BUSINESS_DELIVERY_CONDITIONS.map((condition) => (
            <BusinessCheckbox
              key={condition}
              testID={`business-delivery-condition-${condition}`}
              label={conditionLabel(condition)}
              checked={conditions.includes(condition)}
              minHeight={28}
              onToggle={() => toggleCondition(condition)}
            />
          ))}
          {conditions.includes("other") ? (
            <BusinessField
              testID="business-delivery-condition-other-input"
              label={dictionary.businessDeliveryConditionOtherLabel}
              value={otherCondition}
              onChangeText={(value) => onChange({ deliveryConditionOther: value })}
              error={conditionsError ?? null}
            />
          ) : null}
          {!conditions.includes("other") && conditionsError ? (
            <Text role="alert" color="error" fontSize={12}>
              {conditionsError}
            </Text>
          ) : null}
        </YStack>
      ) : null}
    </YStack>
  );
}
