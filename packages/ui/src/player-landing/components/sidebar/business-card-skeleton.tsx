import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { XStack, YStack } from "tamagui";

export function BusinessCardSkeleton({ testID = "business-card-skeleton" }: { testID?: string }) {
  return (
    <XStack
      testID={testID}
      width="100%"
      p={10}
      gap={10}
      items="center"
      bg="surface"
      borderWidth={1}
      borderColor="borderColor"
      rounded={20}
    >
      <Skeleton width={48} height={48} rounded={14} />
      <YStack flex={1} minW={0} gap={6}>
        <Skeleton width="70%" height={13} />
        <XStack gap={6} flexWrap="wrap">
          <Skeleton width={54} height={16} rounded={999} />
          <Skeleton width={48} height={16} rounded={999} />
        </XStack>
      </YStack>
    </XStack>
  );
}
