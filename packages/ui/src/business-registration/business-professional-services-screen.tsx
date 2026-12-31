import {
  BUSINESS_SERVICE_MODALITIES,
  type BusinessServiceModality,
} from "@aqui-suena/api/client/business-catalog";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import {
  BusinessAddButton,
  BusinessChoiceChip,
  BusinessTagChip,
} from "@aqui-suena/ui/business-registration/business-chip";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import { createBusinessCatalogId } from "@aqui-suena/ui/business-registration/catalog";
import {
  type BusinessServiceFieldErrors,
  validateBusinessServiceForm,
} from "@aqui-suena/ui/business-registration/rules/business-catalog-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessDraftService } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

function modalityLabel(
  modality: BusinessServiceModality,
  dictionary: ReturnType<typeof useLocale>["dictionary"],
): string {
  if (modality === "online") {
    return dictionary.businessServiceModalityOnline;
  }

  return modality === "home"
    ? dictionary.businessServiceModalityHome
    : dictionary.businessServiceModalityInPerson;
}

export function BusinessProfessionalServicesScreen({
  variant,
  services,
  quota,
  onChange,
  onPublish,
  tabs,
  onSelectStep,
}: {
  readonly variant: AuthVariant;
  readonly services: readonly BusinessDraftService[];
  readonly quota: number;
  readonly onChange: (services: readonly BusinessDraftService[]) => void;
  readonly onPublish?: () => void;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [modality, setModality] = useState<BusinessServiceModality>("in-person");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessServiceFieldErrors>({});
  const quotaReached = services.length >= quota;

  const validate = (
    nextName: string,
    nextDescription: string,
    nextModality: BusinessServiceModality,
  ): BusinessServiceFieldErrors =>
    validateBusinessServiceForm({
      kind: "professional",
      name: nextName,
      description: nextDescription,
      modality: nextModality,
    });

  const add = (): void => {
    const nextErrors = validate(name, description, modality);
    setSubmitted(true);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || quotaReached) {
      return;
    }

    onChange([
      ...services,
      {
        id: createBusinessCatalogId("service"),
        name: name.trim(),
        description: description.trim(),
        modality,
        priceCents: null,
      },
    ]);
    setName("");
    setDescription("");
    setSubmitted(false);
    setErrors({});
  };

  const nameField = (
    <BusinessField
      testID="business-service-name"
      label={dictionary.businessServiceName}
      value={name}
      onChangeText={(value) => {
        setName(value);

        if (submitted) {
          setErrors(validate(value, description, modality));
        }
      }}
      error={
        submitted && errors.name === "required" ? dictionary.businessServiceNameRequired : null
      }
    />
  );

  const descriptionField = (
    <BusinessField
      testID="business-service-description"
      label={dictionary.businessServiceDescription}
      value={description}
      onChangeText={(value) => {
        setDescription(value);

        if (submitted) {
          setErrors(validate(name, value, modality));
        }
      }}
      multiline
      minHeight={144}
      error={
        submitted && errors.description === "required"
          ? dictionary.businessServiceDescriptionRequired
          : null
      }
    />
  );

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-professional-services-screen"
      step={4}
      stepLabel={dictionary.businessStepServices}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={12}>
        <YStack width="100%" gap={4}>
          <FittedText
            text={dictionary.businessProfessionalServicesTitle}
            maxFontSize={variant === "mobile" ? 22 : 24}
            minFontSize={16}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <Text color="muted" fontSize={14} lineHeight={1.4}>
            {dictionary.businessProfessionalServicesIntro(quota)}
          </Text>
        </YStack>

        <YStack width="100%" gap={12}>
          {nameField}
          {descriptionField}
        </YStack>

        <YStack width="100%" gap={6}>
          <FittedText
            text={dictionary.businessServiceModality}
            maxFontSize={13}
            minFontSize={10}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <XStack gap={6} flexWrap="wrap">
            {BUSINESS_SERVICE_MODALITIES.map((option) => (
              <BusinessChoiceChip
                key={option}
                testID={`business-service-modality-${option}`}
                label={modalityLabel(option, dictionary)}
                selected={modality === option}
                onPress={() => {
                  setModality(option);

                  if (submitted) {
                    setErrors(validate(name, description, option));
                  }
                }}
              />
            ))}
          </XStack>
          {submitted && errors.modality === "required" ? (
            <Text role="alert" color="error" fontSize={12}>
              {dictionary.businessServiceModalityRequired}
            </Text>
          ) : null}
        </YStack>

        <XStack
          testID="business-service-quote-notice"
          width="100%"
          items="flex-start"
          gap={10}
          p={12}
          bg="surface"
          borderWidth={1}
          borderStyle="dashed"
          borderColor="borderColor"
          rounded={16}
        >
          <Icon name="lock" size={22} tone="muted" />
          <YStack flex={1} minW={0} gap={4}>
            <FittedText
              text={dictionary.businessServiceQuoteTitle}
              maxFontSize={14}
              minFontSize={10}
              color="text"
              fontWeight="700"
              fill={false}
            />
            <Text color="muted" fontSize={12} lineHeight={1.4}>
              {dictionary.businessServiceQuoteBody}
            </Text>
          </YStack>
        </XStack>

        {quotaReached ? (
          <Text role="alert" color="error" fontSize={12}>
            {dictionary.businessCatalogQuotaReached(quota)}
          </Text>
        ) : null}

        <BusinessAddButton
          testID="business-service-add"
          label={dictionary.businessServiceAdd}
          onPress={add}
          disabled={quotaReached}
        />

        <YStack width="100%" gap={6}>
          <FittedText
            testID="business-services-added-title"
            text={dictionary.businessServiceAdded(services.length)}
            maxFontSize={15}
            minFontSize={11}
            color="text"
            fontWeight="700"
            fill={false}
          />
          {services.length === 0 ? (
            <Text color="muted" fontSize={12}>
              {dictionary.businessCatalogEmptyServices}
            </Text>
          ) : (
            <XStack gap={6} flexWrap="wrap">
              {services.map((service, index) => (
                <BusinessTagChip
                  key={service.id}
                  testID={`business-service-added-${index}`}
                  label={service.name}
                  removeLabel={dictionary.businessCatalogRemoveItem(service.name)}
                  onRemove={() => onChange(services.filter((item) => item.id !== service.id))}
                />
              ))}
            </XStack>
          )}
        </YStack>

        <BusinessContinueButton
          testID="business-professional-publish"
          label={dictionary.businessCatalogSaveAndPublish}
          disabled={onPublish === undefined}
          onPress={onPublish}
        />
      </YStack>
    </BusinessScreenLayout>
  );
}
