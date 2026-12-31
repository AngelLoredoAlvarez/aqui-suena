import { AuthScreenLayout } from "@aqui-suena/ui/auth/auth-screen-layout";
import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { BusinessSwitchToggle } from "@aqui-suena/ui/business-registration/business-switch-toggle";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { formatSpotClock, SPOT_AUDIO_MAX_DURATION_SECONDS } from "@aqui-suena/ui/spots/spot-audio";
import type { ReactNode } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

type SpotReadyView = {
  readonly fileName: string;
  readonly durationSeconds: number | null;
};

type OwnershipProps = {
  readonly ownershipAccepted: boolean;
  readonly onToggleOwnership: () => void;
  readonly ownershipError?: boolean;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
};

type LegalLinkProps = {
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
};

export type SpotUploadScreenProps =
  | ({
      readonly variant: AuthVariant;
      readonly mode: "empty";
      readonly onUpload: () => void;
    } & OwnershipProps)
  | {
      readonly variant: AuthVariant;
      readonly mode: "blocked";
      readonly onSeePlans: () => void;
    }
  | ({
      readonly variant: AuthVariant;
      readonly mode: "ready";
      readonly spot: SpotReadyView;
      readonly active: boolean;
      readonly isPlaying: boolean;
      readonly onTogglePreview: () => void;
      readonly onReplace: () => void;
      readonly onDelete: () => void;
      readonly onToggleActive: () => void;
      readonly onSave: () => void;
    } & OwnershipProps)
  | ({
      readonly variant: AuthVariant;
      readonly mode: "uploading";
      readonly fileName: string;
      readonly progress: number;
      readonly onCancelUpload: () => void;
    } & LegalLinkProps)
  | {
      readonly variant: AuthVariant;
      readonly mode: "error";
      readonly fileName: string;
      readonly onRetry: () => void;
    }
  | {
      readonly variant: AuthVariant;
      readonly mode: "load-error";
      readonly onRetry: () => void;
    };

function cardWidth(variant: AuthVariant): number | undefined {
  if (variant === "web") {
    return 560;
  }

  return variant === "tablet" ? 600 : undefined;
}

function LegalLinks({
  prefix,
  testID,
  onTerms,
  onPrivacy,
}: {
  readonly prefix: string;
  readonly testID: string;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
}): ReactNode {
  const { dictionary } = useLocale();

  return (
    <FittedText
      testID={testID}
      text={`${prefix}${dictionary.termsAndConditions}${dictionary.businessLegalConjunction}${dictionary.privacyNotice}${dictionary.businessLegalSuffix}`}
      maxFontSize={12}
      minFontSize={9}
      color="muted"
      numberOfLines={4}
      lineHeight={1.5}
      fill={false}
    >
      {prefix}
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
}

function centeredIcon(name: "mic" | "lock", size: number): ReactNode {
  return (
    <YStack width={64} height={64} rounded={999} bg="surface2" items="center" justify="center">
      <Icon name={name} size={size} tone="accent" />
    </YStack>
  );
}

export function SpotUploadScreen(props: SpotUploadScreenProps) {
  const { dictionary } = useLocale();
  const { variant, mode } = props;

  let content: ReactNode;

  if (mode === "empty") {
    content = (
      <YStack testID="spot-empty" width="100%" gap={12}>
        <YStack width="100%" items="center" gap={12} py={12}>
          {centeredIcon("mic", 30)}
          <FittedText
            text={dictionary.spotEmptyTitle}
            maxFontSize={22}
            minFontSize={16}
            color="text"
            fontWeight="700"
            textAlign="center"
            fill={false}
          />
          <Text color="muted" fontSize={14} lineHeight={1.4} style={{ textAlign: "center" }}>
            {dictionary.spotEmptyBody}
          </Text>
        </YStack>
        <BusinessOwnershipCard
          testID="spot-ownership"
          legalTestID="spot-ownership-legal-text"
          label={dictionary.spotOwnershipDeclaration}
          checked={props.ownershipAccepted}
          onToggle={props.onToggleOwnership}
          error={props.ownershipError ? dictionary.businessOwnershipRequired : undefined}
          onTerms={props.onTerms}
          onPrivacy={props.onPrivacy}
        />
        <BusinessContinueButton
          testID="spot-upload"
          label={dictionary.spotUploadAction}
          onPress={props.onUpload}
        />
      </YStack>
    );
  } else if (mode === "blocked") {
    content = (
      <YStack testID="spot-blocked" width="100%" gap={12}>
        <YStack width="100%" items="center" gap={12} py={12}>
          {centeredIcon("lock", 18)}
          <FittedText
            text={dictionary.spotBlockedTitle}
            maxFontSize={22}
            minFontSize={15}
            color="text"
            fontWeight="700"
            textAlign="center"
            fill={false}
          />
          <Text color="muted" fontSize={14} lineHeight={1.4} style={{ textAlign: "center" }}>
            {dictionary.spotBlockedBody}
          </Text>
        </YStack>
        <BusinessContinueButton
          testID="spot-see-plans"
          label={dictionary.spotSeePlans}
          onPress={props.onSeePlans}
        />
      </YStack>
    );
  } else if (mode === "ready") {
    const durationText =
      props.spot.durationSeconds === null
        ? dictionary.spotMaxDuration(SPOT_AUDIO_MAX_DURATION_SECONDS)
        : dictionary.spotDurationOfMax(
            formatSpotClock(props.spot.durationSeconds),
            SPOT_AUDIO_MAX_DURATION_SECONDS,
          );

    content = (
      <YStack testID="spot-ready" width="100%" gap={12}>
        <YStack width="100%" gap={10}>
          <XStack width="100%" items="center" gap={12}>
            <Button
              testID="spot-preview-toggle"
              type="button"
              role="button"
              aria-label={
                props.isPlaying ? dictionary.spotPreviewPause : dictionary.spotPreviewPlay
              }
              onPress={props.onTogglePreview}
              width={48}
              height={48}
              minH={48}
              p={0}
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              items="center"
              justify="center"
            >
              <Icon name={props.isPlaying ? "pause" : "play"} size={20} tone="accent" />
            </Button>
            <YStack flex={1} minW={0}>
              <FittedText
                text={props.spot.fileName}
                maxFontSize={15}
                minFontSize={11}
                color="text"
                fontWeight="700"
                fill={false}
              />
              <Text color="muted" fontSize={13}>
                {durationText}
              </Text>
            </YStack>
          </XStack>
          <XStack width="100%" gap={12}>
            <Button
              testID="spot-replace"
              type="button"
              role="button"
              aria-label={dictionary.spotReplace}
              onPress={props.onReplace}
              flex={1}
              minH={44}
              px={12}
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              items="center"
              justify="center"
            >
              <FittedText
                text={dictionary.spotReplace}
                maxFontSize={14}
                minFontSize={10}
                color="text"
                fontWeight="700"
                textAlign="center"
              />
            </Button>
            <Button
              testID="spot-delete"
              type="button"
              role="button"
              aria-label={dictionary.spotDelete}
              onPress={props.onDelete}
              flex={1}
              minH={44}
              px={12}
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              items="center"
              justify="center"
            >
              <FittedText
                text={dictionary.spotDelete}
                maxFontSize={14}
                minFontSize={10}
                color="error"
                fontWeight="700"
                textAlign="center"
              />
            </Button>
          </XStack>
          <Text color="muted" fontSize={13} lineHeight={1.4}>
            {dictionary.spotNormalizeNote}
          </Text>
        </YStack>

        <XStack width="100%" items="flex-start" gap={10} p={12} bg="surface2" rounded={16}>
          <Icon name="info" size={20} tone="accent" />
          <YStack flex={1} minW={0} gap={2}>
            <FittedText
              text={dictionary.spotFrequencyTitle}
              maxFontSize={14}
              minFontSize={10}
              color="text"
              fontWeight="700"
              fill={false}
            />
            <Text color="muted" fontSize={13} lineHeight={1.4}>
              {dictionary.spotFrequencyBody}
            </Text>
          </YStack>
        </XStack>

        <BusinessSwitchToggle
          testID="spot-active-switch"
          label={dictionary.spotActiveLabel}
          value={props.active}
          onToggle={props.onToggleActive}
        />

        <BusinessOwnershipCard
          testID="spot-ownership"
          legalTestID="spot-ownership-legal-text"
          label={dictionary.spotOwnershipDeclaration}
          checked={props.ownershipAccepted}
          onToggle={props.onToggleOwnership}
          error={props.ownershipError ? dictionary.businessOwnershipRequired : undefined}
          onTerms={props.onTerms}
          onPrivacy={props.onPrivacy}
        />

        <BusinessContinueButton
          testID="spot-save"
          label={dictionary.spotSave}
          onPress={props.onSave}
        />
      </YStack>
    );
  } else if (mode === "uploading") {
    const progress = Math.max(0, Math.min(100, Math.round(props.progress)));

    content = (
      <YStack testID="spot-uploading" width="100%" gap={10}>
        <YStack width="100%" gap={8} p={12} bg="surface2" rounded={16}>
          <FittedText
            text={props.fileName}
            maxFontSize={15}
            minFontSize={11}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <Text color="muted" fontSize={13}>
            {dictionary.spotUploadingProgress(progress)}
          </Text>
          <YStack
            testID="spot-upload-progress"
            width="100%"
            height={8}
            bg="borderColor"
            rounded={999}
            overflow="hidden"
          >
            <YStack width={`${progress}%`} height="100%" bg="accent" rounded={999} />
          </YStack>
          <Text color="muted" fontSize={13} lineHeight={1.4}>
            {dictionary.spotNormalizeAfterUpload}
          </Text>
        </YStack>
        <LegalLinks
          prefix={dictionary.spotUploadLegalPrefix}
          testID="spot-upload-legal"
          onTerms={props.onTerms}
          onPrivacy={props.onPrivacy}
        />
        <Button
          testID="spot-cancel-upload"
          type="button"
          role="button"
          aria-label={dictionary.spotCancelUpload}
          onPress={props.onCancelUpload}
          bg="transparent"
          borderWidth={0}
          minH={44}
          items="center"
          justify="center"
        >
          <FittedText
            text={dictionary.spotCancelUpload}
            maxFontSize={14}
            minFontSize={10}
            color="accent"
            fontWeight="700"
            textAlign="center"
          />
        </Button>
      </YStack>
    );
  } else if (mode === "error") {
    content = (
      <YStack testID="spot-error" width="100%" gap={10}>
        {props.fileName.length > 0 ? (
          <YStack width="100%" gap={8} p={12} bg="surface2" rounded={16}>
            <FittedText
              text={props.fileName}
              maxFontSize={15}
              minFontSize={11}
              color="text"
              fontWeight="700"
              fill={false}
            />
          </YStack>
        ) : null}
        <XStack
          role="alert"
          width="100%"
          items="flex-start"
          gap={10}
          p={12}
          bg="surface2"
          borderWidth={1}
          borderColor="error"
          rounded={16}
        >
          <Icon name="alert-triangle" size={20} tone="error" />
          <Text color="error" fontSize={13} lineHeight={1.4} flex={1}>
            {dictionary.spotUploadError}
          </Text>
        </XStack>
        <BusinessContinueButton
          testID="spot-retry"
          label={dictionary.spotRetry}
          onPress={props.onRetry}
        />
      </YStack>
    );
  } else {
    content = (
      <YStack testID="spot-load-error" width="100%" gap={12} items="center">
        <Text role="alert" color="error" fontSize={14} style={{ textAlign: "center" }}>
          {dictionary.spotLoadError}
        </Text>
        <BusinessContinueButton
          testID="spot-retry"
          label={dictionary.spotRetry}
          onPress={props.onRetry}
        />
      </YStack>
    );
  }

  return (
    <AuthScreenLayout
      variant={variant}
      title={dictionary.spotTitle}
      cardWidth={cardWidth(variant)}
      testID="spot-upload-screen"
    >
      {content}
    </AuthScreenLayout>
  );
}
