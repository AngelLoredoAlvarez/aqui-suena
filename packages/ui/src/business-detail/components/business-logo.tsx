import type { PhotoView } from "@aqui-suena/api/client/catalog";
import { businessInitials } from "@aqui-suena/ui/business-detail/utils/format";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { Text, YStack } from "tamagui";

export function businessLogoSize({
  variant,
  spacious,
}: {
  variant: "web" | "mobile";
  spacious: boolean;
}): number {
  if (variant === "mobile") {
    return 72;
  }

  return spacious ? 96 : 80;
}

export function BusinessLogo({
  name,
  logo,
  size,
  rounded = size >= 88 ? 24 : 20,
  testID = "business-detail-logo",
}: {
  name: string;
  logo: Pick<PhotoView, "url"> | null;
  size: number;
  rounded?: number;
  testID?: string;
}) {
  const inset = Math.round(size * 0.14);
  const inner = size - inset * 2;

  return (
    <YStack
      testID={testID}
      width={size}
      height={size}
      shrink={0}
      rounded={rounded}
      overflow="hidden"
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      items="center"
      justify="center"
    >
      {logo?.url ? (
        <OptimizedImage
          src={logo.url}
          alt={name}
          width={inner}
          height={inner}
          objectFit="contain"
          rounded={Math.max(8, rounded - 6)}
        />
      ) : (
        <Text color="text" fontWeight="700" fontSize={Math.round(size * 0.34)} numberOfLines={1}>
          {businessInitials(name)}
        </Text>
      )}
    </YStack>
  );
}
