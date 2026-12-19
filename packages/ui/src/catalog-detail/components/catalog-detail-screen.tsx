import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { Button, Text, useMedia, XStack, YStack } from "tamagui";

export type CatalogDetailVariant = "web" | "mobile";

export function catalogDetailContentTopPadding({
  variant,
  isXl,
}: {
  variant: CatalogDetailVariant;
  isXl: boolean;
}): number {
  return variant === "web" && isXl ? 12 : 8;
}

export function CatalogDetailSkeleton({
  variant,
  testIDPrefix,
}: {
  variant: CatalogDetailVariant;
  testIDPrefix: string;
}) {
  const isWide = useMedia().xl;

  if (variant === "web") {
    return (
      <YStack
        testID={`${testIDPrefix}-loading`}
        flex={1}
        minH={0}
        bg="bg"
        gap={10}
        px={isWide ? 24 : 12}
      >
        <XStack shrink={0} height={isWide ? undefined : 48} gap={10} items="center">
          <Skeleton width={32} height={24} rounded={8} />
          <YStack flex={1} minW={0} gap={6}>
            <Skeleton width={180} height={16} />
            <Skeleton width={80} height={11} />
          </YStack>
        </XStack>
        <XStack flex={1} minH={0} gap={isWide ? 20 : 16}>
          <YStack
            width={isWide ? 560 : 400}
            shrink={0}
            self="stretch"
            rounded={28}
            overflow="hidden"
          >
            <Skeleton height="100%" rounded={28} />
          </YStack>
          <YStack
            flex={1}
            minW={0}
            p={20}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            gap={12}
            overflow="hidden"
          >
            <YStack flex={1} minH={0} gap={12} overflow="hidden">
              <XStack justify="space-between" items="center" gap={8}>
                <Skeleton width="45%" height={24} />
                <Skeleton width={80} height={24} />
              </XStack>
              <Skeleton width="80%" height={14} />
              <Skeleton width="60%" height={14} />
            </YStack>
            <Skeleton height={52} rounded={999} />
          </YStack>
        </XStack>
      </YStack>
    );
  }

  return (
    <YStack testID={`${testIDPrefix}-loading`} flex={1} minH={0} bg="bg" px={12} gap={12}>
      <YStack
        flex={1}
        minH={0}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        overflow="hidden"
      >
        <Skeleton height={200} rounded={0} />
        <YStack flex={1} minH={0} gap={10} p={16}>
          <YStack flex={1} minH={0} gap={10} overflow="hidden">
            <XStack justify="space-between" items="center" gap={8}>
              <Skeleton width="55%" height={20} />
              <Skeleton width={70} height={20} />
            </XStack>
            <Skeleton width="80%" height={13} />
            <Skeleton width="60%" height={12} />
          </YStack>
          <Skeleton height={48} rounded={999} />
        </YStack>
      </YStack>
    </YStack>
  );
}

export function CatalogDetailLoading({
  variant,
  testIDPrefix,
}: {
  variant: CatalogDetailVariant;
  testIDPrefix: string;
}) {
  const isXl = useMedia().xl;
  const contentTopPadding = catalogDetailContentTopPadding({ variant, isXl });

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
        <CatalogDetailSkeleton variant={variant} testIDPrefix={testIDPrefix} />
      </PlayerDockLayout>
    </YStack>
  );
}

export function CatalogDetailError({
  variant,
  testIDPrefix,
  onRetry,
}: {
  variant: CatalogDetailVariant;
  testIDPrefix: string;
  onRetry: () => void;
}) {
  const { dictionary } = useLocale();
  const isXl = useMedia().xl;
  const contentTopPadding = catalogDetailContentTopPadding({ variant, isXl });

  return (
    <YStack flex={1} minH={0} bg="bg" pb={variant === "mobile" ? 16 : 12}>
      <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
        <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
          <Text testID={`${testIDPrefix}-error`} role="alert" color="error" fontSize={14}>
            {dictionary.detailError}
          </Text>
          <Button
            testID={`${testIDPrefix}-retry`}
            type="button"
            bg="surface2"
            borderWidth={1}
            borderColor="borderColor"
            rounded={999}
            minH={40}
            px={16}
            onPress={onRetry}
          >
            <Text color="text" fontWeight="700" fontSize={13}>
              {dictionary.retry}
            </Text>
          </Button>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
