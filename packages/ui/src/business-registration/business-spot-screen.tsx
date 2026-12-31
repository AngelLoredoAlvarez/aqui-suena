import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import { BusinessScreenLayout } from "@aqui-suena/ui/business-registration/business-registration-layout";
import type { BusinessRegistrationStepTab } from "@aqui-suena/ui/business-registration/step-navigation";
import { useLocale } from "@aqui-suena/ui/i18n";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import type { SpotAudioSelection } from "@aqui-suena/ui/spots/spot-audio";
import { SpotCaptureSection } from "@aqui-suena/ui/spots/spot-capture-section";
import { YStack } from "tamagui";

export function BusinessSpotScreen({
  variant,
  tabs,
  onSelectStep,
  pickAudio,
  onTerms,
  onPrivacy,
}: {
  readonly variant: AuthVariant;
  readonly tabs?: readonly BusinessRegistrationStepTab[];
  readonly onSelectStep?: (tab: BusinessRegistrationStepTab) => void;
  readonly pickAudio: () => Promise<SpotAudioSelection | null>;
  readonly onTerms?: () => void;
  readonly onPrivacy?: () => void;
}) {
  const { dictionary } = useLocale();

  return (
    <BusinessScreenLayout
      variant={variant}
      testID="business-spot-screen"
      step={4}
      stepLabel={dictionary.businessStepSpot}
      tabs={tabs}
      onSelectStep={onSelectStep}
    >
      <YStack width="100%" gap={12}>
        <FittedText
          text={dictionary.spotTitle}
          maxFontSize={variant === "mobile" ? 22 : 24}
          minFontSize={16}
          color="text"
          fontWeight="700"
          fill={false}
        />
        <SpotCaptureSection pickAudio={pickAudio} onTerms={onTerms} onPrivacy={onPrivacy} />
      </YStack>
    </BusinessScreenLayout>
  );
}
