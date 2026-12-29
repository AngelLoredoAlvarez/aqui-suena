import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessCheckbox } from "@aqui-suena/ui/business-registration/business-checkbox";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessDeliveryToggle } from "@aqui-suena/ui/business-registration/business-delivery-toggle";
import { BusinessField } from "@aqui-suena/ui/business-registration/business-field";
import { BusinessMediaInput } from "@aqui-suena/ui/business-registration/business-media-input";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import {
  type BusinessMediaPicker,
  type BusinessMediaSelection,
  businessRegistrationMediaLayout,
} from "@aqui-suena/ui/business-registration/media";
import { validateBusinessDetails } from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type { BusinessDetailsDraft } from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Text, XStack, YStack } from "tamagui";

const EMPTY_DETAILS: BusinessDetailsDraft = {
  name: "",
  phone: "",
  whatsapp: "",
  address: "",
  hours: "",
  delivery: false,
  ownsMedia: false,
};

export function BusinessDetailsScreen({
  variant,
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
  const [value, setValue] = useState<BusinessDetailsDraft>({
    ...EMPTY_DETAILS,
    ...initialValue,
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validateBusinessDetails>>({});
  const [ownershipError, setOwnershipError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<BusinessMediaSelection | null>(null);
  const [coverPreview, setCoverPreview] = useState<BusinessMediaSelection | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaLayout = businessRegistrationMediaLayout(variant);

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

    if (error === "invalid") {
      return field === "whatsapp"
        ? dictionary.businessWhatsappInvalid
        : dictionary.businessPhoneInvalid;
    }

    return dictionary.requiredField;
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
      name: value.name.trim(),
      phone: value.phone.trim(),
      whatsapp: value.whatsapp.trim(),
      address: value.address.trim(),
      hours: value.hours.trim(),
      delivery: value.delivery,
      ownsMedia: value.ownsMedia,
    });
  };

  const nameField = (
    <BusinessField
      testID="business-name"
      label={dictionary.businessNameLabel}
      value={value.name}
      onChangeText={(next) => update({ name: next })}
      error={errorText("name")}
    />
  );

  const phoneField = (
    <BusinessField
      testID="business-phone"
      label={dictionary.phone}
      value={value.phone}
      onChangeText={(next) => update({ phone: next })}
      error={errorText("phone")}
    />
  );

  const whatsappField = (
    <BusinessField
      testID="business-whatsapp"
      label={dictionary.whatsapp}
      value={value.whatsapp}
      onChangeText={(next) => update({ whatsapp: next })}
      error={errorText("whatsapp")}
    />
  );

  const scheduleField = (
    <BusinessField
      testID="business-schedule"
      label={dictionary.schedule}
      value={value.hours}
      onChangeText={(next) => update({ hours: next })}
      error={null}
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
      <YStack width="100%" gap={10}>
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

        {variant === "mobile" ? (
          <>
            {nameField}
            <XStack width="100%" gap={12} items="flex-start">
              <YStack flex={1} minW={0}>
                {phoneField}
              </YStack>
              <YStack flex={1} minW={0}>
                {whatsappField}
              </YStack>
            </XStack>
            {addressField}
            {scheduleField}
          </>
        ) : (
          <>
            <XStack width="100%" gap={10} items="flex-start">
              <YStack flex={1} minW={0}>
                {nameField}
              </YStack>
              <YStack flex={1} minW={0}>
                {phoneField}
              </YStack>
            </XStack>
            <XStack width="100%" gap={10} items="flex-start">
              <YStack flex={1} minW={0}>
                {whatsappField}
              </YStack>
              <YStack flex={1} minW={0}>
                {scheduleField}
              </YStack>
            </XStack>
            {addressField}
          </>
        )}

        <BusinessDeliveryToggle
          testID="business-delivery"
          label={dictionary.delivery}
          value={value.delivery}
          onToggle={() => update({ delivery: !value.delivery })}
        />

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
            error={ownershipError}
          />
          <YStack width="100%" pl={34}>
            {legalText}
          </YStack>
        </YStack>

        <BusinessContinueButton label={dictionary.businessContinue} onPress={submit} />
      </YStack>
    </BusinessScreenLayout>
  );
}
