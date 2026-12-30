import type { AuthVariant } from "@aqui-suena/ui/auth/types";
import {
  type BusinessMediaKind,
  type BusinessMediaSelection,
  businessFlyerMediaLayout,
  businessRegistrationMediaLayout,
} from "@aqui-suena/ui/business-registration/media";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Icon } from "@aqui-suena/ui/shared";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { Button, XStack } from "tamagui";

function MediaPlaceholder({ isLogo, label }: { readonly isLogo: boolean; readonly label: string }) {
  if (isLogo) {
    return <Icon name="camera" size={26} tone="muted" />;
  }

  return (
    <XStack items="center" justify="center" gap={6} minW={0} maxW="100%">
      <Icon name="image" size={18} tone="muted" />
      <FittedText
        text={label}
        maxFontSize={12}
        minFontSize={9}
        color="muted"
        fontWeight="600"
        textAlign="center"
        fill={false}
      />
    </XStack>
  );
}

export function BusinessMediaInput({
  kind,
  variant,
  testID,
  label,
  preview,
  onPress,
}: {
  readonly kind: BusinessMediaKind;
  readonly variant: AuthVariant;
  readonly testID: string;
  readonly label: string;
  readonly preview: BusinessMediaSelection | null;
  readonly onPress: (() => void) | undefined;
}) {
  const layout = businessRegistrationMediaLayout(variant);
  const isLogo = kind === "logo";
  const isFlyer = kind === "flyer";
  const flyerLayout = isFlyer ? businessFlyerMediaLayout(variant) : null;
  const height = isLogo ? layout.logoSize : (flyerLayout?.height ?? layout.coverHeight);
  const rounded = isLogo ? layout.logoRounded : (flyerLayout?.rounded ?? 18);
  const hasPreview = preview !== null;
  let borderWidth = 2;

  if (hasPreview) {
    borderWidth = isLogo || isFlyer ? 1 : 0;
  }

  return (
    <Button
      testID={testID}
      type="button"
      aria-label={label}
      onPress={onPress}
      width={isLogo ? layout.logoSize : (flyerLayout?.width ?? "100%")}
      height={height}
      minH={height}
      p={hasPreview ? 0 : 6}
      bg={hasPreview || isLogo ? "surface2" : "transparent"}
      borderWidth={borderWidth}
      borderStyle={hasPreview ? "solid" : "dashed"}
      borderColor="borderColor"
      rounded={rounded}
      overflow="hidden"
      items="center"
      justify="center"
    >
      {preview !== null ? (
        <OptimizedImage
          src={preview.uri}
          alt={label}
          fill
          objectFit={isLogo ? "contain" : "cover"}
          rounded={rounded}
          priority
        />
      ) : (
        <MediaPlaceholder isLogo={isLogo} label={label} />
      )}
    </Button>
  );
}
