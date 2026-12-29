import type { PhotoView } from "@aqui-suena/api/client/catalog";
import { OptimizedImage } from "@aqui-suena/ui/optimized-image";
import { YStack } from "tamagui";

export function businessCoverHeight({
  variant,
  spacious,
}: {
  variant: "web" | "mobile";
  spacious: boolean;
}): number {
  if (variant === "mobile") {
    return 100;
  }

  return spacious ? 220 : 140;
}

export function BusinessCover({
  name,
  cover,
  height,
  testID = "business-detail-cover",
}: {
  name: string;
  cover: Pick<PhotoView, "url"> | null;
  height: number;
  testID?: string;
}) {
  if (cover?.url === null || cover?.url === undefined || cover.url.trim().length === 0) {
    return null;
  }

  return (
    <YStack
      testID={testID}
      width="100%"
      height={height}
      shrink={0}
      rounded={18}
      overflow="hidden"
      bg="surface2"
    >
      <OptimizedImage src={cover.url} alt={name} fill objectFit="cover" rounded={18} priority />
    </YStack>
  );
}
