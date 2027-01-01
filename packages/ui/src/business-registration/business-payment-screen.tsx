import { type PlanId, planOffer } from "@aqui-suena/api/client/plans";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessChoiceChip } from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessFormAlert } from "@aqui-suena/ui/business-registration/business-form-alert";
import {
  BUSINESS_PAYMENT_METHODS,
  type BusinessCardForm,
  type BusinessPaymentMethod,
  formatBusinessCardExpiry,
  formatBusinessCardNumber,
  sanitizeBusinessCardCvv,
  sanitizeBusinessCardExpiry,
  sanitizeBusinessCardNumber,
  validateBusinessCardForm,
} from "@aqui-suena/ui/business-registration/payment";
import {
  type BusinessBillingPeriod,
  formatBusinessPlanPrice,
} from "@aqui-suena/ui/business-registration/plan";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

export type BusinessPaymentFormSubmission =
  | { readonly method: "card"; readonly card: BusinessCardForm }
  | { readonly method: "cash" | "spei" };

function paymentCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "web") {
    return 640;
  }

  return variant === "tablet" ? 600 : undefined;
}

function methodLabel(
  method: BusinessPaymentMethod,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string {
  if (method === "cash") {
    return dictionary.businessPaymentMethodCash;
  }

  if (method === "spei") {
    return dictionary.businessPaymentMethodSpei;
  }

  return dictionary.businessPaymentMethodCard;
}

function actionLabelFor(
  method: BusinessPaymentMethod,
  amountLabel: string,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string {
  if (method === "card") {
    return dictionary.businessPaymentPayAmount(amountLabel);
  }

  if (method === "cash") {
    return dictionary.businessPaymentGenerateCash;
  }

  return dictionary.businessPaymentGenerateSpei;
}

function cardNumberError(
  submitted: boolean,
  error: "required" | "invalid" | undefined,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (!submitted) return null;

  if (error === "required") return dictionary.businessPaymentCardNumberRequired;

  if (error === "invalid") return dictionary.businessPaymentCardNumberInvalid;

  return null;
}

function cardExpiryError(
  submitted: boolean,
  error: "required" | "invalid" | undefined,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (!submitted) return null;

  if (error === "required") return dictionary.businessPaymentCardExpiryRequired;

  if (error === "invalid") return dictionary.businessPaymentCardExpiryInvalid;

  return null;
}

function cardCvvError(
  submitted: boolean,
  error: "required" | "invalid" | undefined,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string | null {
  if (!submitted) return null;

  if (error === "required") return dictionary.businessPaymentCardCvvRequired;

  if (error === "invalid") return dictionary.businessPaymentCardCvvInvalid;

  return null;
}

export function BusinessPaymentScreen({
  variant,
  planId,
  billingPeriod,
  initialMethod = "card",
  submitting = false,
  error = false,
  onSubmit,
}: {
  readonly variant: AuthVariant;
  readonly planId: PlanId;
  readonly billingPeriod: BusinessBillingPeriod;
  readonly initialMethod?: BusinessPaymentMethod;
  readonly submitting?: boolean;
  readonly error?: boolean;
  readonly onSubmit?: (submission: BusinessPaymentFormSubmission) => void;
}) {
  const { dictionary } = useLocale();
  const [method, setMethod] = useState<BusinessPaymentMethod>(initialMethod);

  const [card, setCard] = useState<BusinessCardForm>({
    number: "",
    name: "",
    expiry: "",
    cvv: "",
  });

  const [submitted, setSubmitted] = useState(false);

  const offer = planOffer(planId);
  const amountCents = billingPeriod === "annual" ? offer.priceAnnual : offer.priceMonthly;
  const amountLabel = formatBusinessPlanPrice(amountCents);

  const periodLabel =
    billingPeriod === "annual"
      ? dictionary.businessPaymentPeriodYear
      : dictionary.businessPaymentPeriodMonth;

  const errors = validateBusinessCardForm(card);

  const updateCard = (patch: Partial<BusinessCardForm>): void => {
    setCard((current) => ({ ...current, ...patch }));
  };

  const submit = (): void => {
    if (method !== "card") {
      onSubmit?.({ method });
      return;
    }

    setSubmitted(true);

    if (Object.keys(errors).length > 0) {
      return;
    }

    onSubmit?.({ method: "card", card });
  };

  const actionLabel = actionLabelFor(method, amountLabel, dictionary);

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={paymentCardWidth(variant)}
      testID="business-payment-screen"
    >
      <YStack width="100%" gap={12}>
        <FittedText
          text={dictionary.businessPaymentTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <YStack
          testID="business-payment-plan-summary"
          width="100%"
          gap={4}
          p={14}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={24}
        >
          <XStack width="100%" justify="space-between" gap={8}>
            <FittedText
              text={dictionary.businessPlanName(planId)}
              maxFontSize={16}
              minFontSize={11}
              color="text"
              fontWeight="700"
              fill={false}
            />
            <FittedText
              text={`${amountLabel} MXN / ${periodLabel}`}
              maxFontSize={16}
              minFontSize={11}
              color="text"
              fontWeight="700"
              fill={false}
            />
          </XStack>
          <Text color="muted" fontSize={13} lineHeight={1.4}>
            {dictionary.businessPaymentChargeNote(periodLabel)}
          </Text>
        </YStack>
        <FittedText
          text={dictionary.businessPaymentMethodLabel}
          maxFontSize={13}
          minFontSize={10}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <XStack width="100%" gap={8}>
          {BUSINESS_PAYMENT_METHODS.map((option) => (
            <XStack key={option} flex={1}>
              <BusinessChoiceChip
                testID={`business-payment-method-${option}`}
                label={methodLabel(option, dictionary)}
                selected={method === option}
                disabled={submitting}
                onPress={() => setMethod(option)}
              />
            </XStack>
          ))}
        </XStack>
        {method === "card" ? (
          <YStack
            testID="business-payment-card-fields"
            width="100%"
            gap={10}
            p={12}
            borderWidth={1}
            borderColor="borderColor"
            rounded={20}
          >
            <XStack items="flex-start" gap={6}>
              <Icon name="lock" size={16} tone="muted" />
              <Text flex={1} color="muted" fontSize={12} lineHeight={1.4}>
                {dictionary.businessPaymentCardSecureNote}
              </Text>
            </XStack>
            <BusinessField
              testID="business-payment-card-number"
              label={dictionary.businessPaymentCardNumberLabel}
              value={card.number}
              placeholder={dictionary.businessPaymentCardNumberPlaceholder}
              onChangeText={(value) =>
                updateCard({ number: formatBusinessCardNumber(sanitizeBusinessCardNumber(value)) })
              }
              error={cardNumberError(submitted, errors.number, dictionary)}
            />
            <BusinessField
              testID="business-payment-card-name"
              label={dictionary.businessPaymentCardNameLabel}
              value={card.name}
              placeholder={dictionary.businessPaymentCardNamePlaceholder}
              onChangeText={(value) => updateCard({ name: value })}
              error={
                submitted && errors.name === "required"
                  ? dictionary.businessPaymentCardNameRequired
                  : null
              }
            />
            <XStack width="100%" gap={10}>
              <XStack flex={1}>
                <BusinessField
                  testID="business-payment-card-expiry"
                  label={dictionary.businessPaymentCardExpiryLabel}
                  value={card.expiry}
                  placeholder={dictionary.businessPaymentCardExpiryPlaceholder}
                  onChangeText={(value) =>
                    updateCard({
                      expiry: formatBusinessCardExpiry(sanitizeBusinessCardExpiry(value)),
                    })
                  }
                  error={cardExpiryError(submitted, errors.expiry, dictionary)}
                />
              </XStack>
              <XStack flex={1}>
                <BusinessField
                  testID="business-payment-card-cvv"
                  label={dictionary.businessPaymentCardCvvLabel}
                  value={card.cvv}
                  placeholder={dictionary.businessPaymentCardCvvPlaceholder}
                  onChangeText={(value) => updateCard({ cvv: sanitizeBusinessCardCvv(value) })}
                  error={cardCvvError(submitted, errors.cvv, dictionary)}
                />
              </XStack>
            </XStack>
          </YStack>
        ) : (
          <Text testID="business-payment-method-note" color="muted" fontSize={14} lineHeight={1.4}>
            {method === "cash"
              ? dictionary.businessPaymentCashNote
              : dictionary.businessPaymentSpeiNote}
          </Text>
        )}
        {error ? <BusinessFormAlert message={dictionary.businessPaymentSubmitError} /> : null}
        <BusinessContinueButton
          testID="business-payment-submit"
          label={actionLabel}
          loadingLabel={actionLabel}
          loading={submitting}
          onPress={submit}
        />
      </YStack>
    </AuthScreenLayout>
  );
}
