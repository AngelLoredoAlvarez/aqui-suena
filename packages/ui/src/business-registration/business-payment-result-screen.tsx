import type { BillingPayment } from "@aqui-suena/api/client/billing";
import type { PlanId } from "@aqui-suena/api/client/plans";
import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessFormAlert } from "@aqui-suena/ui/business-registration/business-form-alert";
import {
  type BusinessPaymentMethod,
  businessPaymentResultMode,
} from "@aqui-suena/ui/business-registration/payment";
import { formatBusinessPlanPrice } from "@aqui-suena/ui/business-registration/plan";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { type ReactNode, useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

function resultCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "web") {
    return 640;
  }

  return variant === "tablet" ? 600 : undefined;
}

function formattedDate(value: string | null, locale: string): string {
  if (value === null) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function SummaryRow({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <XStack width="100%" justify="space-between" gap={12}>
      <Text color="muted" fontSize={13}>
        {label}
      </Text>
      <Text
        color="text"
        fontSize={13}
        fontWeight="700"
        style={{ textAlign: "right", flexShrink: 1 }}
      >
        {value}
      </Text>
    </XStack>
  );
}

export function BusinessPaymentResultScreen({
  variant,
  payment,
  planId,
  email,
  refreshing = false,
  refreshError = false,
  onRefresh,
  onRetry,
  onChooseMethod,
  onCopy,
  onOpenNextAction,
  onViewBusiness,
}: {
  readonly variant: AuthVariant;
  readonly payment: BillingPayment;
  readonly planId: PlanId;
  readonly email?: string | null;
  readonly refreshing?: boolean;
  readonly refreshError?: boolean;
  readonly onRefresh?: () => void;
  readonly onRetry?: () => void;
  readonly onChooseMethod?: (method?: BusinessPaymentMethod) => void;
  readonly onCopy?: (text: string) => void;
  readonly onOpenNextAction?: () => void;
  readonly onViewBusiness?: () => void;
}) {
  const { dictionary, locale } = useLocale();
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  const mode = businessPaymentResultMode(payment);
  const planName = dictionary.businessPlanName(planId);
  const amountLabel = formatBusinessPlanPrice(payment.amount);
  let methodLabel = dictionary.businessPaymentMethodCard;

  if (payment.method === "cash") {
    methodLabel = dictionary.businessPaymentMethodValueCash;
  } else if (payment.method === "spei") {
    methodLabel = dictionary.businessPaymentMethodSpei;
  }
  const expiresLabel = formattedDate(payment.expiresAt, locale);

  const planSummary = (
    <YStack
      testID="business-payment-plan-summary"
      width="100%"
      gap={8}
      p={14}
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={24}
    >
      <SummaryRow label={dictionary.businessPaymentPlanLabel} value={planName} />
      <SummaryRow label={dictionary.businessPaymentAmountLabel} value={`${amountLabel} MXN`} />
      {mode === "success" || mode === "pending" || mode === "card-redirect" ? (
        <SummaryRow label={dictionary.businessPaymentMethodLabel} value={methodLabel} />
      ) : null}
    </YStack>
  );

  const changeMethodButton = (
    <Button
      testID="business-payment-secondary"
      type="button"
      role="button"
      width="100%"
      minH={48}
      bg="transparent"
      borderWidth={0}
      items="center"
      justify="center"
      onPress={() => onChooseMethod?.()}
    >
      <FittedText
        text={dictionary.businessPaymentChangeMethod}
        maxFontSize={14}
        minFontSize={10}
        color="text"
        fontWeight="700"
        textAlign="center"
      />
    </Button>
  );

  const headingOf = (text: string) => (
    <FittedText
      text={text}
      maxFontSize={variant === "mobile" ? 22 : 24}
      minFontSize={16}
      color="text"
      fontWeight="700"
      fill={false}
    />
  );

  let content: ReactNode;

  if (mode === "success") {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentSuccessTitle)}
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
            text={dictionary.businessPaymentSuccessHeading}
            maxFontSize={22}
            minFontSize={15}
            color="text"
            fontWeight="700"
            textAlign="center"
          />
          <Text color="muted" fontSize={14} style={{ textAlign: "center" }}>
            {dictionary.businessPaymentSuccessBody}
          </Text>
        </YStack>
        <YStack
          width="100%"
          gap={8}
          p={14}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={24}
        >
          <SummaryRow label={dictionary.businessPaymentPlanLabel} value={planName} />
          <SummaryRow label={dictionary.businessPaymentAmountLabel} value={`${amountLabel} MXN`} />
          <SummaryRow label={dictionary.businessPaymentMethodLabel} value={methodLabel} />
          <SummaryRow label={dictionary.businessPaymentFolioLabel} value={payment.id} />
        </YStack>
        {email === undefined || email === null ? null : (
          <XStack width="100%" items="flex-start" gap={10}>
            <Icon name="mail" size={20} tone="muted" />
            <Text flex={1} color="text" fontSize={14}>
              {dictionary.businessPaymentReceiptEmail(email)}
            </Text>
          </XStack>
        )}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentViewBusiness}
          onPress={onViewBusiness}
        />
      </YStack>
    );
  } else if (mode === "cash-reference" || mode === "spei-reference") {
    const cash = mode === "cash-reference";

    if (acknowledged) {
      content = (
        <YStack width="100%" gap={12}>
          {headingOf(dictionary.businessPaymentPendingTitle)}
          <YStack width="100%" items="center" gap={12} py={12}>
            <YStack
              width={72}
              height={72}
              rounded={999}
              bg="surface2"
              items="center"
              justify="center"
            >
              <Icon name="clock" size={36} tone="accent" />
            </YStack>
            <FittedText
              text={dictionary.businessPaymentPendingHeading}
              maxFontSize={22}
              minFontSize={15}
              color="text"
              fontWeight="700"
              textAlign="center"
            />
            <Text color="muted" fontSize={14} style={{ textAlign: "center" }}>
              {dictionary.businessPaymentPendingBody}
            </Text>
          </YStack>
          {planSummary}
          <Text color="muted" fontSize={14}>
            {dictionary.businessPaymentPendingNote}
          </Text>
          {refreshError ? (
            <BusinessFormAlert message={dictionary.businessPaymentRefreshError} />
          ) : null}
          <BusinessContinueButton
            testID="business-payment-primary"
            label={dictionary.businessPaymentCheckPayment}
            loading={refreshing}
            onPress={onRefresh}
          />
          <Button
            testID="business-payment-view-reference"
            type="button"
            role="button"
            width="100%"
            minH={48}
            bg="transparent"
            borderWidth={0}
            items="center"
            justify="center"
            onPress={() => setAcknowledged(false)}
          >
            <FittedText
              text={dictionary.businessPaymentViewReference}
              maxFontSize={14}
              minFontSize={10}
              color="text"
              fontWeight="700"
              textAlign="center"
            />
          </Button>
        </YStack>
      );
    } else {
      content = (
        <YStack width="100%" gap={12}>
          {headingOf(
            cash ? dictionary.businessPaymentCashTitle : dictionary.businessPaymentSpeiTitle,
          )}
          {planSummary}
          <YStack
            testID="business-payment-reference"
            width="100%"
            gap={8}
            p={14}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={24}
          >
            <Text color="muted" fontSize={13}>
              {cash
                ? dictionary.businessPaymentCashReferenceLabel
                : dictionary.businessPaymentSpeiReferenceLabel}
            </Text>
            <XStack width="100%" items="center" gap={10}>
              <Text flex={1} color="text" fontSize={20} fontWeight="700">
                {payment.reference ?? "—"}
              </Text>
              {onCopy === undefined || payment.reference === null ? null : (
                <Button
                  testID="business-payment-copy"
                  type="button"
                  role="button"
                  minH={44}
                  px={12}
                  bg="surface2"
                  borderWidth={1}
                  borderColor="borderColor"
                  rounded={999}
                  onPress={() => {
                    setCopied(true);
                    onCopy(payment.reference ?? "");
                  }}
                >
                  <FittedText
                    text={
                      copied ? dictionary.businessPaymentCopied : dictionary.businessPaymentCopy
                    }
                    maxFontSize={13}
                    minFontSize={10}
                    color="text"
                    fontWeight="700"
                  />
                </Button>
              )}
            </XStack>
            <SummaryRow
              label={dictionary.businessPaymentAmountLabel}
              value={`${amountLabel} MXN`}
            />
            <SummaryRow label={dictionary.businessPaymentExpiresLabel} value={expiresLabel} />
          </YStack>
          <Text color="muted" fontSize={14} lineHeight={1.4}>
            {cash
              ? dictionary.businessPaymentCashAfterNote
              : dictionary.businessPaymentSpeiAfterNote}
          </Text>
          <BusinessContinueButton
            testID="business-payment-primary"
            label={
              cash
                ? dictionary.businessPaymentHaveReference
                : dictionary.businessPaymentHaveTransfer
            }
            onPress={() => setAcknowledged(true)}
          />
          {changeMethodButton}
        </YStack>
      );
    }
  } else if (mode === "card-redirect") {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentRedirectHeading)}
        <Text color="muted" fontSize={14} lineHeight={1.4}>
          {dictionary.businessPaymentRedirectBody}
        </Text>
        {planSummary}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentContinueVerification}
          onPress={onOpenNextAction}
        />
        <BusinessContinueButton
          testID="business-payment-secondary"
          label={dictionary.businessPaymentCheckPayment}
          loading={refreshing}
          onPress={onRefresh}
        />
      </YStack>
    );
  } else if (mode === "pending") {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentPendingTitle)}
        <YStack width="100%" items="center" gap={12} py={12}>
          <YStack
            width={72}
            height={72}
            rounded={999}
            bg="surface2"
            items="center"
            justify="center"
          >
            <Icon name="clock" size={36} tone="accent" />
          </YStack>
          <FittedText
            text={dictionary.businessPaymentPendingHeading}
            maxFontSize={22}
            minFontSize={15}
            color="text"
            fontWeight="700"
            textAlign="center"
          />
          <Text color="muted" fontSize={14} style={{ textAlign: "center" }}>
            {dictionary.businessPaymentPendingBody}
          </Text>
        </YStack>
        {planSummary}
        <SummaryRow label={dictionary.businessPaymentExpiresLabel} value={expiresLabel} />
        {refreshError ? (
          <BusinessFormAlert message={dictionary.businessPaymentRefreshError} />
        ) : null}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentCheckPayment}
          loading={refreshing}
          onPress={onRefresh}
        />
      </YStack>
    );
  } else if (mode === "expired") {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentExpiredHeading)}
        <BusinessFormAlert message={dictionary.businessPaymentExpiredBody} />
        {planSummary}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentNewReference}
          onPress={onRetry}
        />
        <Button
          testID="business-payment-secondary"
          type="button"
          role="button"
          width="100%"
          minH={48}
          bg="transparent"
          borderWidth={0}
          items="center"
          justify="center"
          onPress={() => onChooseMethod?.("card")}
        >
          <FittedText
            text={dictionary.businessPaymentPayWithCard}
            maxFontSize={14}
            minFontSize={10}
            color="text"
            fontWeight="700"
            textAlign="center"
          />
        </Button>
      </YStack>
    );
  } else if (mode === "declined") {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentDeclinedHeading)}
        <BusinessFormAlert message={dictionary.businessPaymentDeclinedBody} />
        {planSummary}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentRetry}
          onPress={onRetry}
        />
        <Button
          testID="business-payment-secondary"
          type="button"
          role="button"
          width="100%"
          minH={48}
          bg="transparent"
          borderWidth={0}
          items="center"
          justify="center"
          onPress={() => onChooseMethod?.("cash")}
        >
          <FittedText
            text={dictionary.businessPaymentPayWithCashOrSpei}
            maxFontSize={14}
            minFontSize={10}
            color="text"
            fontWeight="700"
            textAlign="center"
          />
        </Button>
      </YStack>
    );
  } else {
    content = (
      <YStack width="100%" gap={12}>
        {headingOf(dictionary.businessPaymentRefundedHeading)}
        <BusinessFormAlert message={dictionary.businessPaymentRefundedBody} />
        {planSummary}
        <BusinessContinueButton
          testID="business-payment-primary"
          label={dictionary.businessPaymentRetry}
          onPress={onRetry}
        />
      </YStack>
    );
  }

  return (
    <AuthScreenLayout
      variant={variant}
      cardWidth={resultCardWidth(variant)}
      testID="business-payment-result-screen"
    >
      {content}
    </AuthScreenLayout>
  );
}
