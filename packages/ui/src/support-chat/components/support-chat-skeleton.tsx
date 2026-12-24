import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { YStack } from "tamagui";

export function SupportChatMessagesSkeleton({
  testID = "support-chat-messages-skeleton",
}: {
  testID?: string;
}) {
  return (
    <YStack testID={testID} width="100%" gap={10} pb={8}>
      <YStack self="flex-start" width="76%">
        <Skeleton height={54} rounded={16} />
      </YStack>
      <YStack self="flex-end" width="56%">
        <Skeleton height={40} rounded={16} />
      </YStack>
      <YStack self="flex-start" width="82%">
        <Skeleton height={66} rounded={16} />
      </YStack>
    </YStack>
  );
}
