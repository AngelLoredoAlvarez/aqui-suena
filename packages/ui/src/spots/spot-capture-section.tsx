import { BusinessContinueButton } from "@aqui-suena/ui/business-registration/business-continue-button";
import { BusinessFormSection } from "@aqui-suena/ui/business-registration/business-form-section";
import { BusinessOwnershipCard } from "@aqui-suena/ui/business-registration/business-ownership-card";
import { useLocale } from "@aqui-suena/ui/i18n";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import {
  formatSpotClock,
  SPOT_AUDIO_MAX_DURATION_SECONDS,
  type SpotAudioSelection,
} from "@aqui-suena/ui/spots/spot-audio";
import { useSpotAudioPreview } from "@aqui-suena/ui/spots/use-spot-audio-preview";
import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";
import { useSpotUploadSession } from "@aqui-suena/ui/spots/use-spot-upload-session";
import type { ReactNode } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

export type SpotCaptureSectionProps = {
  readonly pickAudio: () => Promise<SpotAudioSelection | null>;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
};

export function SpotCaptureSection({ pickAudio, onTerms, onPrivacy }: SpotCaptureSectionProps) {
  const { dictionary } = useLocale();
  const statusQuery = useSpotStatus();
  const session = useSpotUploadSession({ pickAudio });
  const readyUri = session.state.kind === "ready" ? session.state.spot.uri : null;
  const preview = useSpotAudioPreview(readyUri);

  if (statusQuery.data === undefined || !statusQuery.data.enabled) {
    return null;
  }

  const ownershipCard = (
    <BusinessOwnershipCard
      testID="spot-capture-ownership"
      legalTestID="spot-capture-legal-text"
      label={dictionary.spotOwnershipDeclaration}
      checked={session.ownershipAccepted}
      onToggle={session.toggleOwnership}
      error={session.ownershipError ? dictionary.businessOwnershipRequired : undefined}
      onTerms={onTerms}
      onPrivacy={onPrivacy}
    />
  );

  let content: ReactNode;

  if (session.state.kind === "empty") {
    content = (
      <>
        <XStack width="100%" items="center" gap={12} p={12} bg="surface2" rounded={18}>
          <YStack
            width={40}
            height={40}
            minW={40}
            rounded={999}
            bg="surface"
            items="center"
            justify="center"
          >
            <Icon name="mic" size={20} tone="accent" />
          </YStack>
          <YStack flex={1} minW={0} gap={2}>
            <FittedText
              text={dictionary.spotCaptureTitle}
              maxFontSize={15}
              minFontSize={11}
              color="text"
              fontWeight="700"
              fill={false}
            />
            <Text color="muted" fontSize={13}>
              {dictionary.spotCaptureHint}
            </Text>
          </YStack>
        </XStack>
        {ownershipCard}
        <BusinessContinueButton
          testID="spot-capture-upload"
          label={dictionary.spotUploadAction}
          onPress={() => void session.requestUpload()}
        />
      </>
    );
  } else if (session.state.kind === "ready") {
    const { spot } = session.state;

    const durationText =
      spot.durationSeconds === null
        ? dictionary.spotMaxDuration(SPOT_AUDIO_MAX_DURATION_SECONDS)
        : dictionary.spotDurationOfMax(
            formatSpotClock(spot.durationSeconds),
            SPOT_AUDIO_MAX_DURATION_SECONDS,
          );

    content = (
      <>
        <XStack width="100%" items="center" gap={12}>
          <Button
            testID="spot-capture-preview"
            type="button"
            role="button"
            aria-label={
              preview.isPlaying ? dictionary.spotPreviewPause : dictionary.spotPreviewPlay
            }
            onPress={preview.toggle}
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
            <Icon name={preview.isPlaying ? "pause" : "play"} size={20} tone="accent" />
          </Button>
          <YStack flex={1} minW={0}>
            <FittedText
              text={spot.fileName}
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
            testID="spot-capture-replace"
            type="button"
            role="button"
            aria-label={dictionary.spotReplace}
            onPress={() => void session.replaceSpot()}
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
            testID="spot-capture-delete"
            type="button"
            role="button"
            aria-label={dictionary.spotDelete}
            onPress={session.deleteSpot}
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
        {ownershipCard}
      </>
    );
  } else if (session.state.kind === "uploading") {
    const progress = Math.max(0, Math.min(100, Math.round(session.state.progress)));

    content = (
      <>
        <YStack width="100%" gap={8} p={12} bg="surface2" rounded={16}>
          <FittedText
            text={session.state.fileName}
            maxFontSize={15}
            minFontSize={11}
            color="text"
            fontWeight="700"
            fill={false}
          />
          <Text color="muted" fontSize={13}>
            {dictionary.spotUploadingProgress(progress)}
          </Text>
          <YStack width="100%" height={8} bg="borderColor" rounded={999} overflow="hidden">
            <YStack width={`${progress}%`} height="100%" bg="accent" rounded={999} />
          </YStack>
        </YStack>
        <Button
          testID="spot-capture-cancel-upload"
          type="button"
          role="button"
          aria-label={dictionary.spotCancelUpload}
          onPress={session.cancelUpload}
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
      </>
    );
  } else {
    content = (
      <>
        {session.state.fileName.length > 0 ? (
          <YStack width="100%" gap={8} p={12} bg="surface2" rounded={16}>
            <FittedText
              text={session.state.fileName}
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
          testID="spot-capture-retry"
          label={dictionary.spotRetry}
          onPress={() => void session.retry()}
        />
      </>
    );
  }

  return (
    <BusinessFormSection testID="business-section-spot" title={dictionary.spotSectionTitle}>
      {content}
    </BusinessFormSection>
  );
}
