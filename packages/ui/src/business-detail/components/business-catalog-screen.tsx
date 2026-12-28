import type { BusinessDetailData } from "@aqui-suena/api/client/directory";
import {
  type BusinessDetailLoader,
  useBusinessDetail,
} from "@aqui-suena/ui/business-detail/hooks/use-business-detail";
import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { fitSkeletonCount } from "@aqui-suena/ui/shared/skeleton-fit";
import { Fragment, type ReactNode, useRef } from "react";
import {
  Button,
  type GetRef,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  XStack,
  YStack,
} from "tamagui";

export type BusinessCatalogKind = "products" | "services";

export function BusinessCatalogSkeleton({ kind }: { kind: BusinessCatalogKind }) {
  const media = useMedia();
  const viewportHeight = useViewportHeight();

  const rowCount = fitSkeletonCount({
    viewportHeight,
    reservedHeight: (media.xl ? 258 : 250) + (isWeb ? 0 : 48),
    itemHeight: kind === "products" ? 92 : 76,
    min: 2,
    max: 6,
    fallback: 3,
  });

  return (
    <YStack testID={`business-${kind}-loading`} flex={1} minH={0} bg="bg" px={12} gap={12}>
      <YStack
        testID={`business-${kind}-skeleton-card`}
        flex={1}
        minH={0}
        bg="surface"
        borderWidth={1}
        borderColor="borderColor"
        rounded={28}
        overflow="hidden"
      >
        <XStack px={16} py={10} justify="space-between" items="center" gap={8} flexWrap="wrap">
          <Skeleton width={90} height={16} />
          <Skeleton width={80} height={12} />
        </XStack>
        <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
          <YStack px={12} pb={16}>
            {Array.from({ length: rowCount }, (_, row) =>
              kind === "products" ? (
                <XStack
                  key={row}
                  p={8}
                  minH={92}
                  gap={12}
                  items="center"
                  borderBottomWidth={1}
                  borderColor="borderColor"
                >
                  <Skeleton width={72} height={72} rounded={14} />
                  <YStack flex={1} minW={0} gap={6}>
                    <Skeleton width="60%" height={14} />
                    <Skeleton width="80%" height={11} />
                  </YStack>
                  <Skeleton width={48} height={14} />
                </XStack>
              ) : (
                <XStack
                  key={row}
                  p={8}
                  minH={76}
                  gap={12}
                  items="center"
                  borderBottomWidth={1}
                  borderColor="borderColor"
                >
                  <Skeleton width={56} height={56} rounded={14} />
                  <YStack flex={1} minW={0} gap={6}>
                    <XStack justify="space-between" items="center" gap={8}>
                      <Skeleton width="55%" height={14} />
                      <Skeleton width={52} height={14} />
                    </XStack>
                    <Skeleton width="80%" height={11} />
                  </YStack>
                </XStack>
              ),
            )}
          </YStack>
        </ScrollView>
      </YStack>
    </YStack>
  );
}

export function BusinessCatalogLoading({ kind }: { kind: BusinessCatalogKind }) {
  return (
    <YStack flex={1} minH={0} bg="bg" pb={16}>
      <PlayerDockLayout contentTopPadding={8} player={<PersistentPlayer />}>
        <BusinessCatalogSkeleton kind={kind} />
      </PlayerDockLayout>
    </YStack>
  );
}

export function BusinessCatalogScreen<T>({
  kind,
  businessId,
  load,
  selectItems,
  getKey,
  renderItem,
}: {
  kind: BusinessCatalogKind;
  businessId: string;
  load?: BusinessDetailLoader;
  selectItems: (data: BusinessDetailData) => readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T, data: BusinessDetailData) => ReactNode;
}) {
  const { dictionary } = useLocale();
  const query = useBusinessDetail(businessId, load);
  const listScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const listHoverRef = useRef<TamaguiElement>(null);

  const listWebScrollbar = useHoverScrollbar({
    scrollRef: listScrollRef,
    hoverRef: listHoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });

  const listNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });

  const listScrollbar = isWeb ? listWebScrollbar : listNativeScrollbar;

  if (query.isPending) {
    return <BusinessCatalogLoading kind={kind} />;
  }

  if (query.isError || query.data === undefined) {
    return (
      <YStack flex={1} minH={0} bg="bg" pb={16}>
        <PlayerDockLayout contentTopPadding={8} player={<PersistentPlayer />}>
          <YStack flex={1} minH={0} items="center" justify="center" gap={12} p={24}>
            <Text testID={`business-${kind}-error`} role="alert" color="error" fontSize={14}>
              {dictionary.detailError}
            </Text>
            <Button
              testID={`business-${kind}-retry`}
              type="button"
              bg="surface2"
              borderWidth={1}
              borderColor="borderColor"
              rounded={999}
              minH={40}
              px={16}
              onPress={() => void query.refetch()}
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

  const data = query.data;
  const items = selectItems(data);

  const countLabel =
    kind === "products"
      ? dictionary.productsCount(items.length)
      : dictionary.servicesCount(items.length);

  return (
    <YStack testID={`business-${kind}`} flex={1} minH={0} bg="bg" pb={16}>
      <PlayerDockLayout contentTopPadding={8} player={<PersistentPlayer />}>
        <YStack flex={1} minH={0} px={12} gap={12}>
          <YStack
            flex={1}
            minH={0}
            bg="surface"
            borderWidth={1}
            borderColor="borderColor"
            rounded={28}
            overflow="hidden"
          >
            <XStack px={16} py={10} justify="space-between" items="center" gap={8}>
              <XStack flex={1} minW={0}>
                <FittedText
                  text={countLabel}
                  maxFontSize={16}
                  minFontSize={10}
                  color="text"
                  fontWeight="700"
                />
              </XStack>
              <FittedText
                text={dictionary.pricesInMxn}
                maxFontSize={12}
                minFontSize={8}
                color="muted"
                fill={false}
              />
            </XStack>
            <YStack
              ref={listHoverRef}
              position="relative"
              flex={1}
              minH={0}
              style={{ paddingRight: 8 }}
            >
              <ScrollView
                ref={listScrollRef}
                testID={`business-${kind}-scroll`}
                flex={1}
                minH={0}
                showsVerticalScrollIndicator={false}
                {...(isWeb ? {} : listNativeScrollbar.handlers)}
              >
                <YStack px={12} pb={16}>
                  {items.map((item) => (
                    <Fragment key={getKey(item)}>{renderItem(item, data)}</Fragment>
                  ))}
                </YStack>
              </ScrollView>
              <ScrollbarThumb
                testID={`business-${kind}-scroll-thumb`}
                orientation="vertical"
                geometry={listScrollbar.geometry}
                visible={listScrollbar.visible}
                dragging={listScrollbar.dragging}
                thumbRef={listScrollbar.thumbRef}
              />
            </YStack>
          </YStack>
        </YStack>
      </PlayerDockLayout>
    </YStack>
  );
}
