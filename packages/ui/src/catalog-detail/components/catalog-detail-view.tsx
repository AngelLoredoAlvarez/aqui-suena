import type { BusinessDetailView as Business } from "@aqui-suena/api/client";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon, type IconName } from "@aqui-suena/ui/shared";
import { BackButton } from "@aqui-suena/ui/shared/back-button";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { whatsappUrl } from "@aqui-suena/ui/shared/utils/contact-links";
import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { Button, ScrollView, Text, useMedia, XStack, YStack } from "tamagui";

export type CatalogDetailVariant = "web" | "mobile";

export type CatalogDetailTestIDs = {
  root: string;
  back: string;
  visual: string;
  whatsapp: string;
};

export type CatalogDetailVisual = {
  photoUrl: string | null;
  alt: string;
  placeholderIcon: IconName;
};

export type CatalogDetailViewProps = {
  variant: CatalogDetailVariant;
  business: Business;
  name: string;
  priceLabel: string;
  description: string | null;
  disclaimer: string;
  headerLabel: string;
  backLabel: string;
  whatsappCta: string;
  visual: CatalogDetailVisual;
  testIDs: CatalogDetailTestIDs;
  onBack?: () => void;
};

export function CatalogDetailView({
  variant,
  business,
  name,
  priceLabel,
  description,
  disclaimer,
  headerLabel,
  backLabel,
  whatsappCta,
  visual,
  testIDs,
  onBack,
}: CatalogDetailViewProps) {
  const media = useMedia();
  const isWideVariant = variant === "web";
  const isWide = media.xl;
  const wa = whatsappUrl(business.phone);

  const header = (
    <XStack width="100%" minW={0} gap={8} items="center">
      {onBack !== undefined ? (
        <BackButton testID={testIDs.back} label={backLabel} onPress={onBack} />
      ) : null}
      <YStack flex={1} minW={0} gap={1}>
        <XStack width="100%" minW={0}>
          <FittedText
            text={business.name}
            maxFontSize={18}
            minFontSize={10}
            color="text"
            fontWeight="700"
          />
        </XStack>
        <Text color="muted" fontSize={13}>
          {headerLabel}
        </Text>
      </YStack>
    </XStack>
  );

  const visualContent = (rounded: number) =>
    visual.photoUrl !== null ? (
      <OptimizedImage
        src={visual.photoUrl}
        alt={visual.alt}
        fill
        objectFit="cover"
        rounded={rounded}
      />
    ) : (
      <YStack flex={1} bg="surface2" items="center" justify="center">
        <Icon name={visual.placeholderIcon} size={40} tone="muted" />
      </YStack>
    );

  const summary = (
    <>
      <XStack justify="space-between" items="flex-start" gap={10}>
        <Text
          color="text"
          fontWeight="700"
          fontSize={isWideVariant ? 26 : 22}
          flex={1}
          numberOfLines={3}
        >
          {name}
        </Text>
        <Text color="accent" fontWeight="700" fontSize={isWideVariant ? 26 : 22}>
          {priceLabel}
        </Text>
      </XStack>
      {description !== null ? (
        <Text color="muted" fontSize={14} lineHeight={1.45}>
          {description}
        </Text>
      ) : null}
      <Text color="muted" fontSize={12}>
        {disclaimer}
      </Text>
    </>
  );

  const whatsappAction =
    wa !== null ? (
      <Button
        testID={testIDs.whatsapp}
        type="button"
        mt={isWideVariant ? "auto" : undefined}
        minH={48}
        gap={8}
        items="center"
        justify="center"
        bg="accent"
        rounded={999}
        onPress={() => openExternal(wa)}
      >
        <Icon name="message-circle" size={20} tone="onAccent" />
        <Text color="onAccent" fontWeight="700" fontSize={14}>
          {whatsappCta}
        </Text>
      </Button>
    ) : null;

  const info = (
    <YStack flex={isWideVariant ? 1 : undefined} minW={0} gap={10}>
      {summary}
      {whatsappAction}
    </YStack>
  );

  if (!isWideVariant) {
    return (
      <YStack testID={testIDs.root} flex={1} minH={0} bg="bg" px={12} gap={12}>
        <YStack
          flex={1}
          minH={0}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
          overflow="hidden"
        >
          <YStack testID={testIDs.visual} height={200} shrink={0}>
            {visualContent(0)}
          </YStack>
          <YStack flex={1} minH={0} gap={10} p={16}>
            <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
              <YStack gap={10}>{summary}</YStack>
            </ScrollView>
            {whatsappAction}
          </YStack>
        </YStack>
      </YStack>
    );
  }

  return (
    <YStack testID={testIDs.root} flex={1} minH={0} bg="bg" gap={10} px={isWide ? 24 : 12}>
      <XStack shrink={0} height={isWide ? undefined : 48} gap={10} items="center">
        {header}
      </XStack>
      <XStack flex={1} minH={0} gap={isWide ? 20 : 16}>
        <YStack
          testID={testIDs.visual}
          width={isWide ? 560 : 400}
          shrink={0}
          self="stretch"
          rounded={28}
          overflow="hidden"
        >
          {visualContent(28)}
        </YStack>
        <YStack
          flex={1}
          minW={0}
          p={20}
          bg="surface"
          borderWidth={1}
          borderColor="borderColor"
          rounded={28}
        >
          {info}
        </YStack>
      </XStack>
    </YStack>
  );
}
