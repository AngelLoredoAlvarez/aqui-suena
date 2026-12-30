import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessMediaInput } from "@aqui-suena/ui/business-registration/business-media-input";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import {
  type BusinessMediaPicker,
  type BusinessMediaSelection,
  businessFlyerMediaLayout,
} from "@aqui-suena/ui/business-registration/media";
import { validateBusinessFlyer } from "@aqui-suena/ui/business-registration/rules/business-flyer-validation";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import type {
  BusinessFlyerDraft,
  BusinessFlyerFieldErrors,
} from "@aqui-suena/ui/business-registration/types";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

function flyerCardWidth(variant: AuthVariant): number | undefined {
  if (variant === "tablet") {
    return 880;
  }

  return variant === "web" ? 920 : undefined;
}

export type BusinessFlyerSubmission = {
  readonly flyer: BusinessMediaSelection;
  readonly ownsMedia: boolean;
};

export function BusinessFlyerScreen({
  variant,
  initialFlyer = null,
  initialOwnsMedia = false,
  onPickFlyer,
  onDraftChange,
  onSubmit,
  onTerms,
  onPrivacy,
  tabs,
  onSelectStep,
}: {
  readonly variant: AuthVariant;
  readonly initialFlyer?: BusinessMediaSelection | null;
  readonly initialOwnsMedia?: boolean;
  readonly onPickFlyer?: BusinessMediaPicker;
  readonly onDraftChange?: (value: BusinessFlyerDraft) => void;
  readonly onSubmit?: (value: BusinessFlyerSubmission) => void;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
}) {
  const { dictionary } = useLocale();
  const [preview, setPreview] = useState<BusinessMediaSelection | null>(initialFlyer);
  const [ownsMedia, setOwnsMedia] = useState(initialOwnsMedia);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BusinessFlyerFieldErrors>({});
  const [mediaError, setMediaError] = useState<string | null>(null);
  const wide = variant !== "mobile";
  const flyerLayout = businessFlyerMediaLayout(variant);

  const checkErrors = (
    nextPreview: BusinessMediaSelection | null,
    nextOwnsMedia: boolean,
  ): BusinessFlyerFieldErrors =>
    validateBusinessFlyer({ hasFlyer: nextPreview !== null, ownsMedia: nextOwnsMedia });

  const pickFlyer = async (): Promise<void> => {
    if (onPickFlyer === undefined) {
      return;
    }

    setMediaError(null);

    try {
      const selection = await onPickFlyer();

      if (selection === null) {
        return;
      }

      setPreview(selection);

      if (submitted) {
        setErrors(checkErrors(selection, ownsMedia));
      }
    } catch {
      setMediaError(dictionary.businessMediaUploadError);
    }
  };

  const toggleOwnership = (): void => {
    const next = !ownsMedia;

    setOwnsMedia(next);
    onDraftChange?.({ ownsMedia: next });

    if (submitted) {
      setErrors(checkErrors(preview, next));
    }
  };

  const submit = (): void => {
    const nextErrors = checkErrors(preview, ownsMedia);

    setErrors(nextErrors);
    setSubmitted(true);

    if (Object.keys(nextErrors).length > 0 || preview === null) {
      return;
    }

    onSubmit?.({ flyer: preview, ownsMedia });
  };

  const flyerError =
    submitted && errors.flyer === "required" ? dictionary.businessFlyerRequired : null;

  const ownershipError =
    submitted && errors.ownsMedia === "required" ? dictionary.businessOwnershipRequired : null;

  const actionLabel =
    preview === null ? dictionary.businessFlyerUpload : dictionary.businessFlyerChangeImage;

  const pick = (): void => {
    void pickFlyer();
  };

  const previewInput = (
    <BusinessMediaInput
      kind="flyer"
      variant={variant}
      testID="business-flyer-upload"
      label={actionLabel}
      preview={preview}
      onPress={onPickFlyer === undefined ? undefined : pick}
    />
  );

  const changeButton = (
    <Button
      testID="business-flyer-change"
      type="button"
      role="button"
      width="100%"
      minH={44}
      px={16}
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={999}
      items="center"
      justify="center"
      onPress={onPickFlyer === undefined ? undefined : pick}
    >
      <FittedText
        text={actionLabel}
        maxFontSize={14}
        minFontSize={10}
        color="text"
        fontWeight="700"
        textAlign="center"
        fill={false}
      />
    </Button>
  );

  const heading = (
    <FittedText
      text={dictionary.businessFlyerTitle}
      maxFontSize={wide ? 24 : 22}
      minFontSize={16}
      color="text"
      fontWeight="700"
      fill={false}
    />
  );

  const intro = (
    <FittedText
      text={dictionary.businessFlyerIntro}
      maxFontSize={14}
      minFontSize={10}
      color="muted"
      numberOfLines={3}
      lineHeight={1.4}
      fill={false}
    />
  );

  const hint = (
    <FittedText
      text={dictionary.businessFlyerFormatHint}
      maxFontSize={13}
      minFontSize={10}
      color="muted"
      numberOfLines={2}
      lineHeight={1.4}
      fill={false}
    />
  );

  const message = (
    <>
      {flyerError !== null ? (
        <Text role="alert" color="error" fontSize={12}>
          {flyerError}
        </Text>
      ) : null}
      {mediaError !== null ? (
        <Text role="alert" color="error" fontSize={12}>
          {mediaError}
        </Text>
      ) : null}
    </>
  );

  const ownership = (
    <BusinessOwnershipCard
      testID="business-flyer-ownership"
      legalTestID="business-flyer-legal-text"
      label={dictionary.businessFlyerOwnershipDeclaration}
      checked={ownsMedia}
      onToggle={toggleOwnership}
      error={ownershipError}
      onTerms={onTerms}
      onPrivacy={onPrivacy}
    />
  );

  const submitButton = (
    <BusinessContinueButton
      testID="business-flyer-submit"
      label={dictionary.businessFlyerSave}
      onPress={submit}
    />
  );

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-flyer-screen"
      step={4}
      stepLabel={dictionary.businessStepFlyer}
      tabs={tabs}
      onSelectStep={onSelectStep}
      cardWidth={flyerCardWidth(variant)}
    >
      {wide ? (
        <XStack width="100%" gap={20} items="flex-start">
          <YStack width={flyerLayout.width === "100%" ? "100%" : flyerLayout.width} shrink={0}>
            {previewInput}
          </YStack>
          <YStack flex={1} minW={0} gap={12}>
            {heading}
            {intro}
            {changeButton}
            {message}
            {hint}
            {ownership}
            {submitButton}
          </YStack>
        </XStack>
      ) : (
        <YStack width="100%" gap={12}>
          {heading}
          {intro}
          {previewInput}
          {changeButton}
          {message}
          {hint}
          {ownership}
          {submitButton}
        </YStack>
      )}
    </BusinessScreenLayout>
  );
}
