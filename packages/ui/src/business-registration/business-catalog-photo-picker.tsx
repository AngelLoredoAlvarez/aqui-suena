import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import type {
  BusinessMediaPicker,
  BusinessMediaSelection,
} from "@aqui-suena/ui/business-registration/media";
import { useLocale } from "@aqui-suena/ui/i18n";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useState } from "react";
import { Button, Text, XStack, YStack } from "tamagui";

const PRODUCT_PHOTO_SIZE = 96;

function workPhotoHeight(variant: AuthVariant): number {
  if (variant === "mobile") {
    return 114;
  }

  return variant === "tablet" ? 120 : 150;
}

function servicePhotoHeight(variant: AuthVariant): number {
  if (variant === "mobile") {
    return 120;
  }

  return variant === "tablet" ? 132 : 156;
}

function photoHeightFor(kind: "product" | "work" | "service", variant: AuthVariant): number {
  if (kind === "service") {
    return servicePhotoHeight(variant);
  }

  if (kind === "work") {
    return workPhotoHeight(variant);
  }

  return PRODUCT_PHOTO_SIZE;
}

export function BusinessCatalogPhotoPicker({
  variant,
  kind,
  photos,
  maxPhotos,
  onChange,
  onPick,
  testID,
  addLabel,
  removeLabel,
}: {
  readonly variant: AuthVariant;
  readonly kind: "product" | "work" | "service";
  readonly photos: readonly BusinessMediaSelection[];
  readonly maxPhotos: number;
  readonly onChange: (photos: readonly BusinessMediaSelection[]) => void;
  readonly onPick?: BusinessMediaPicker;
  readonly testID: string;
  readonly addLabel: string;
  readonly removeLabel: (index: number) => string;
}) {
  const { dictionary } = useLocale();
  const [mediaError, setMediaError] = useState<string | null>(null);
  const work = kind === "work";
  const flexible = kind !== "product";
  const photoHeight = photoHeightFor(kind, variant);
  const removeSize = kind === "product" ? 28 : 40;

  const pick = async (): Promise<void> => {
    if (onPick === undefined || photos.length >= maxPhotos) {
      return;
    }

    setMediaError(null);

    try {
      const selection = await onPick();

      if (selection !== null) {
        onChange([...photos, selection]);
      }
    } catch {
      setMediaError(dictionary.businessMediaUploadError);
    }
  };

  const renderPreview = (photo: BusinessMediaSelection, index: number) => (
    <YStack
      key={`${photo.uri}-${index}`}
      testID={`${testID}-preview-${index}`}
      position="relative"
      width={flexible ? undefined : PRODUCT_PHOTO_SIZE}
      flex={flexible ? 1 : undefined}
      height={photoHeight}
      rounded={16}
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      overflow="hidden"
    >
      <OptimizedImage
        src={photo.uri}
        alt={`${addLabel} ${index + 1}`}
        fill
        objectFit="cover"
        rounded={16}
        priority
      />
      <Button
        testID={`${testID}-remove-${index}`}
        type="button"
        role="button"
        aria-label={removeLabel(index + 1)}
        position="absolute"
        t={2}
        r={2}
        width={removeSize}
        height={removeSize}
        minH={removeSize}
        p={0}
        bg="bg"
        rounded={999}
        opacity={0.92}
        items="center"
        justify="center"
        onPress={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}
      >
        <Icon name="x" size={16} tone="text" />
      </Button>
    </YStack>
  );

  const addButton = (
    <Button
      testID={`${testID}-add`}
      type="button"
      role="button"
      aria-label={addLabel}
      disabled={onPick === undefined || photos.length >= maxPhotos}
      onPress={() => {
        void pick();
      }}
      width={flexible ? undefined : PRODUCT_PHOTO_SIZE}
      flex={flexible ? 1 : undefined}
      height={photoHeight}
      minH={photoHeight}
      p={6}
      gap={6}
      bg="transparent"
      borderWidth={2}
      borderStyle="dashed"
      borderColor="borderColor"
      rounded={16}
      opacity={onPick === undefined || photos.length >= maxPhotos ? 0.5 : 1}
      flexDirection="column"
      items="center"
      justify="center"
    >
      <Icon name={work ? "camera" : "plus"} size={work ? 24 : 20} tone="muted" />
      {flexible ? (
        <FittedText
          text={addLabel}
          maxFontSize={12}
          minFontSize={9}
          color="muted"
          fontWeight="700"
          textAlign="center"
          fill={false}
        />
      ) : null}
    </Button>
  );

  const spacer = (key: string) => (flexible ? <YStack key={key} flex={1} /> : null);

  return (
    <YStack width="100%" gap={6}>
      <XStack width="100%" gap={8} items="flex-start">
        {photos.map(renderPreview)}
        {photos.length < maxPhotos ? addButton : null}
        {flexible
          ? Array.from({ length: Math.max(0, maxPhotos - photos.length - 1) }, (_, index) =>
              spacer(`spacer-${index}`),
            )
          : null}
      </XStack>
      {mediaError !== null ? (
        <Text role="alert" color="error" fontSize={12}>
          {mediaError}
        </Text>
      ) : null}
    </YStack>
  );
}
