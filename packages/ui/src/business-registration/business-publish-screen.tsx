import type { PlanId } from "@aqui-suena/api/client/plans";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessFormSection } from "@aqui-suena/ui/business-registration/business-form-section";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import {
  type BusinessPublishAcceptance,
  businessPublishRequiresPayment,
  validateBusinessPublishAcceptance,
} from "@aqui-suena/ui/business-registration/publish";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Button, YStack } from "tamagui";

export function BusinessPublishScreen({
  variant,
  planId,
  tabs,
  onSelectStep,
  onSubmit,
  onTerms,
  onPrivacy,
}: {
  readonly variant: AuthVariant;
  readonly planId: PlanId | null;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
  readonly onSubmit?: (acceptance: BusinessPublishAcceptance) => void;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
}) {
  const { dictionary } = useLocale();
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const errors = validateBusinessPublishAcceptance({ ageConfirmed, termsAccepted });

  const actionLabel = businessPublishRequiresPayment(planId)
    ? dictionary.businessPublishContinueToPayment
    : dictionary.businessPublishAcceptAndPublish;

  const submit = (): void => {
    setSubmitted(true);

    if (Object.keys(errors).length > 0) {
      return;
    }

    onSubmit?.({ ageConfirmed, termsAccepted });
  };

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-publish-screen"
      step={4}
      stepLabel={dictionary.businessStepPublish}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={12}>
        <FittedText
          text={dictionary.businessPublishTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <BusinessFormSection
          testID="business-publish-terms-section"
          title={dictionary.businessPublishTermsTitle}
        >
          <FittedText
            text={dictionary.businessPublishTermsBody}
            maxFontSize={13}
            minFontSize={10}
            color="muted"
            numberOfLines={3}
            lineHeight={1.4}
            fill={false}
          />
          <Button
            testID="business-publish-privacy-link"
            type="button"
            role="link"
            bg="transparent"
            borderWidth={0}
            p={0}
            minH={32}
            items="flex-start"
            justify="flex-start"
            onPress={onPrivacy}
          >
            <FittedText
              text={dictionary.businessPublishPrivacySummary}
              maxFontSize={13}
              minFontSize={10}
              color="accent"
              fontWeight="700"
              fill={false}
            />
          </Button>
        </BusinessFormSection>
        <BusinessCheckbox
          testID="business-publish-age"
          label={dictionary.businessPublishAgeDeclaration}
          checked={ageConfirmed}
          onToggle={() => {
            const next = !ageConfirmed;

            setAgeConfirmed(next);

            if (submitted) {
              setSubmitted(true);
            }
          }}
          align="flex-start"
          error={
            submitted && errors.age === "required" ? dictionary.businessPublishAgeRequired : null
          }
        />
        <BusinessOwnershipCard
          testID="business-publish-terms"
          legalTestID="business-publish-legal"
          label={dictionary.businessPublishTermsDeclaration}
          checked={termsAccepted}
          onToggle={() => {
            setTermsAccepted((current) => !current);

            if (submitted) {
              setSubmitted(true);
            }
          }}
          error={
            submitted && errors.terms === "required"
              ? dictionary.businessPublishTermsRequired
              : null
          }
          onTerms={onTerms}
          onPrivacy={onPrivacy}
        />
        <BusinessContinueButton
          testID="business-publish-submit"
          label={actionLabel}
          onPress={submit}
        />
      </YStack>
    </BusinessScreenLayout>
  );
}
