import { type BusinessCategory, businessCategoryKind } from "@aqui-suena/api/categories";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessDeliveryOptions } from "@aqui-suena/ui/business-registration/business-delivery-options";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessFormSection } from "@aqui-suena/ui/business-registration/business-form-section";
import { BusinessMediaInput } from "@aqui-suena/ui/business-registration/business-media-input";
import { BusinessPhoneField } from "@aqui-suena/ui/business-registration/business-phone-field";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import { BusinessScheduleEditor } from "@aqui-suena/ui/business-registration/business-schedule-editor";
import { BusinessSpecialHoursEditor } from "@aqui-suena/ui/business-registration/business-special-hours-editor";
import { BusinessSwitchToggle } from "@aqui-suena/ui/business-registration/business-switch-toggle";
import { resolveBusinessCountry } from "@aqui-suena/ui/business-registration/country-codes";
import {
  type BusinessMediaPicker,
  type BusinessMediaSelection,
  businessRegistrationMediaLayout,
} from "@aqui-suena/ui/business-registration/media";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import {
  sanitizeBusinessName,
  sanitizePhoneInput,
} from "@aqui-suena/ui/business-registration/rules/input-masks";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessDetailsDraft } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

const EMPTY_DETAILS: BusinessDetailsDraft = {
  name: "",
  phone: "",
  phoneCountry: "MX",
  whatsapp: "",
  whatsappCountry: "MX",
  address: "",
  weeklyHours: [],
  specialHours: [],
  delivery: false,
  deliveryPricing: "free",
  deliveryConditions: [],
  deliveryConditionOther: "",
  ownsMedia: false,
  offersEmergency24h: false,
  offers24hService: false,
};

function initialDetails(initialValue?: Partial<BusinessDetailsDraft>): BusinessDetailsDraft {
  return {
    ...EMPTY_DETAILS,
    ...initialValue,
    name: sanitizeBusinessName(initialValue?.name ?? ""),
    phone: sanitizePhoneInput(initialValue?.phone ?? ""),
    phoneCountry: resolveBusinessCountry(initialValue?.phoneCountry).iso,
    whatsapp: sanitizePhoneInput(initialValue?.whatsapp ?? ""),
    whatsappCountry: resolveBusinessCountry(initialValue?.whatsappCountry).iso,
    weeklyHours: initialValue?.weeklyHours ?? [],
    specialHours: initialValue?.specialHours ?? [],
    deliveryPricing: initialValue?.deliveryPricing ?? "free",
    deliveryConditions: initialValue?.deliveryConditions ?? [],
    deliveryConditionOther: initialValue?.deliveryConditionOther ?? "",
  };
}

export function BusinessDetailsScreen({
  variant,
  category = null,
  initialValue,
  onSubmit,
  onDraftChange,
  onPickLogo,
  onPickCover,
  onTerms,
  onPrivacy,
  tabs,
  onSelectStep,
}: {
  variant: AuthVariant;
  category?: BusinessCategory | null;
  initialValue?: Partial<BusinessDetailsDraft>;
  onSubmit?: (value: BusinessDetailsDraft) => void;
  onDraftChange?: (value: BusinessDetailsDraft) => void;
  onPickLogo?: BusinessMediaPicker;
  onPickCover?: BusinessMediaPicker;
  onTerms?: () => void;
  onPrivacy?: () => void;
  tabs?: readonly BusinessRegistrationStepTab[];
  onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const [value, setValue] = useState<BusinessDetailsDraft>(() => initialDetails(initialValue));
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validateBusinessDetails>>({});
  const [ownershipError, setOwnershipError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<BusinessMediaSelection | null>(null);
  const [coverPreview, setCoverPreview] = useState<BusinessMediaSelection | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaLayout = businessRegistrationMediaLayout(variant);
  const categoryKind = businessCategoryKind(category);

  const logoOverlayPosition =
    variant === "mobile"
      ? { t: Math.round((mediaLayout.coverHeight - mediaLayout.logoSize) / 2) }
      : { b: 8 };

  const pickMedia = async (
    picker: BusinessMediaPicker | undefined,
    apply: (selection: BusinessMediaSelection) => void,
  ): Promise<void> => {
    if (picker === undefined) {
      return;
    }

    setMediaError(null);

    try {
      const selection = await picker();

      if (selection !== null) {
        apply(selection);
      }
    } catch {
      setMediaError(dictionary.businessMediaUploadError);
    }
  };

  const update = (patch: Partial<BusinessDetailsDraft>): void => {
    const next = { ...value, ...patch };
    setValue(next);
    onDraftChange?.(next);

    if (submitted) {
      const nextErrors = validateBusinessDetails(next);
      setErrors(nextErrors);
      setOwnershipError(
        nextErrors.ownsMedia === "required" ? dictionary.businessOwnershipRequired : null,
      );
    }
  };

  const errorText = (field: "name" | "phone" | "whatsapp" | "address"): string | null => {
    const error = errors[field];

    if (error === undefined) {
      return null;
    }

    if (error === "required") {
      return dictionary.requiredField;
    }

    if (field === "name") {
      return dictionary.businessNameInvalid;
    }

    return field === "whatsapp"
      ? dictionary.businessWhatsappInvalid
      : dictionary.businessPhoneInvalid;
  };

  const submit = (): void => {
    const nextErrors = validateBusinessDetails(value);
    setErrors(nextErrors);
    setSubmitted(true);
    setOwnershipError(
      nextErrors.ownsMedia === "required" ? dictionary.businessOwnershipRequired : null,
    );

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSubmit?.({
      ...value,
      name: value.name.trim(),
      phone: sanitizePhoneInput(value.phone),
      whatsapp: sanitizePhoneInput(value.whatsapp),
      address: value.address.trim(),
      weeklyHours: value.weeklyHours.map((entry) => ({ ...entry })),
      specialHours: value.specialHours.map((entry) => ({
        ...entry,
        ranges: entry.ranges.map((range) => ({ ...range })),
      })),
      deliveryConditions: [...value.deliveryConditions],
      deliveryConditionOther: value.deliveryConditionOther.trim(),
      offersEmergency24h: categoryKind === "services" && value.offersEmergency24h,
      offers24hService: categoryKind === "commerce" && value.offers24hService,
    });
  };

  const nameField = (
    <BusinessField
      testID="business-name"
      label={dictionary.businessNameLabel}
      value={value.name}
      onChangeText={(next) => update({ name: sanitizeBusinessName(next) })}
      error={errorText("name")}
    />
  );

  const phoneField = (
    <BusinessPhoneField
      testID="business-phone"
      label={dictionary.phone}
      value={value.phone}
      countryIso={value.phoneCountry}
      onChangeText={(next) => update({ phone: next })}
      onChangeCountry={(iso) => update({ phoneCountry: iso })}
      error={errorText("phone")}
    />
  );

  const whatsappField = (
    <BusinessPhoneField
      testID="business-whatsapp"
      label={dictionary.whatsapp}
      value={value.whatsapp}
      countryIso={value.whatsappCountry}
      onChangeText={(next) => update({ whatsapp: next })}
      onChangeCountry={(iso) => update({ whatsappCountry: iso })}
      error={errorText("whatsapp")}
    />
  );

  const addressField = (
    <BusinessField
      testID="business-address"
      label={dictionary.address}
      value={value.address}
      onChangeText={(next) => update({ address: next })}
      error={errorText("address")}
    />
  );

  const scheduleEditor = (
    <BusinessScheduleEditor
      value={value.weeklyHours}
      onChange={(weeklyHours) => update({ weeklyHours })}
      error={
        submitted && errors.weeklyHours === "invalid" ? dictionary.businessScheduleInvalid : null
      }
    />
  );

  const specialHoursEditor = (
    <BusinessSpecialHoursEditor
      value={value.specialHours}
      onChange={(specialHours) => update({ specialHours })}
      error={
        submitted && errors.specialHours === "invalid"
          ? dictionary.businessSpecialHoursInvalid
          : null
      }
    />
  );

  let deliveryConditionsError: string | null = null;

  if (submitted && errors.deliveryConditions !== undefined) {
    deliveryConditionsError =
      errors.deliveryConditions === "required"
        ? dictionary.businessDeliveryConditionsRequired
        : dictionary.businessDeliveryConditionOtherRequired;
  }

  const legalCopy = `${dictionary.businessLegalSeePrefix}${dictionary.termsAndConditions}${dictionary.businessLegalConjunction}${dictionary.privacyNotice}${dictionary.businessLegalSuffix}`;

  const legalText = (
    <FittedText
      testID="business-legal-text"
      text={legalCopy}
      maxFontSize={12}
      minFontSize={9}
      color="muted"
      numberOfLines={3}
      lineHeight={1.5}
      fill={false}
    >
      {dictionary.businessLegalSeePrefix}
      <Text
        role="link"
        color="accent"
        fontWeight="700"
        textDecorationLine="underline"
        onPress={onTerms}
      >
        {dictionary.termsAndConditions}
      </Text>
      {dictionary.businessLegalConjunction}
      <Text
        role="link"
        color="accent"
        fontWeight="700"
        textDecorationLine="underline"
        onPress={onPrivacy}
      >
        {dictionary.privacyNotice}
      </Text>
      {dictionary.businessLegalSuffix}
    </FittedText>
  );

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-details-screen"
      step={2}
      stepLabel={dictionary.businessStepBusiness}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={12}>
        <BusinessFormSection
          testID="business-section-identity"
          title={dictionary.businessSectionIdentity}
        >
          <YStack testID="business-media-overlay" position="relative" width="100%">
            <BusinessMediaInput
              kind="cover"
              variant={variant}
              testID="business-cover-upload"
              label={dictionary.businessCoverUpload}
              preview={coverPreview}
              onPress={
                onPickCover === undefined
                  ? undefined
                  : () => {
                      void pickMedia(onPickCover, setCoverPreview);
                    }
              }
            />
            <YStack
              testID="business-logo-overlay"
              position="absolute"
              l={8}
              {...logoOverlayPosition}
              z={1}
            >
              <BusinessMediaInput
                kind="logo"
                variant={variant}
                testID="business-logo-upload"
                label={dictionary.businessLogoUpload}
                preview={logoPreview}
                onPress={
                  onPickLogo === undefined
                    ? undefined
                    : () => {
                        void pickMedia(onPickLogo, setLogoPreview);
                      }
                }
              />
            </YStack>
          </YStack>
          {mediaError !== null ? (
            <Text role="alert" color="error" fontSize={12}>
              {mediaError}
            </Text>
          ) : null}
        </BusinessFormSection>

        <BusinessFormSection
          testID="business-section-details"
          title={dictionary.businessSectionDetails}
        >
          {variant === "mobile" ? (
            <>
              {nameField}
              {phoneField}
              {whatsappField}
              {addressField}
            </>
          ) : (
            <>
              {nameField}
              <XStack width="100%" gap={10} items="flex-start">
                <YStack flex={1} minW={0}>
                  {phoneField}
                </YStack>
                <YStack flex={1} minW={0}>
                  {whatsappField}
                </YStack>
              </XStack>
              {addressField}
            </>
          )}
        </BusinessFormSection>

        <BusinessFormSection
          testID="business-section-hours"
          title={dictionary.businessSectionHours}
        >
          {scheduleEditor}
          {specialHoursEditor}
        </BusinessFormSection>

        <BusinessFormSection
          testID="business-section-service"
          title={dictionary.businessSectionService}
          contentGap={4}
        >
          <BusinessSwitchToggle
            testID="business-delivery"
            label={dictionary.businessDeliveryQuestion}
            value={value.delivery}
            onToggle={() => update({ delivery: !value.delivery })}
          />

          {value.delivery ? (
            <BusinessDeliveryOptions
              pricing={value.deliveryPricing}
              conditions={value.deliveryConditions}
              otherCondition={value.deliveryConditionOther}
              onChange={(patch) => update(patch)}
              conditionsError={deliveryConditionsError}
            />
          ) : null}

          {categoryKind === "services" ? (
            <BusinessSwitchToggle
              testID="business-emergency-24h"
              label={dictionary.businessEmergency24hQuestion}
              value={value.offersEmergency24h}
              onToggle={() => update({ offersEmergency24h: !value.offersEmergency24h })}
            />
          ) : null}

          {categoryKind === "commerce" ? (
            <BusinessSwitchToggle
              testID="business-24h-service"
              label={dictionary.business24hServiceQuestion}
              value={value.offers24hService}
              onToggle={() => update({ offers24hService: !value.offers24hService })}
            />
          ) : null}
        </BusinessFormSection>

        <BusinessFormSection
          testID="business-section-permissions"
          title={dictionary.businessSectionPermissions}
        >
          <YStack
            width="100%"
            gap={6}
            p={12}
            bg="surface2"
            rounded={16}
            borderWidth={1}
            borderColor={ownershipError ? "error" : "surface2"}
          >
            <BusinessCheckbox
              testID="business-ownership"
              label={dictionary.businessOwnershipDeclaration}
              checked={value.ownsMedia}
              onToggle={() => update({ ownsMedia: !value.ownsMedia })}
              align="flex-start"
              error={ownershipError}
            />
            <YStack width="100%" pl={34}>
              {legalText}
            </YStack>
          </YStack>
        </BusinessFormSection>

        <BusinessContinueButton label={dictionary.businessContinue} onPress={submit} />
      </YStack>
    </BusinessScreenLayout>
  );
}
