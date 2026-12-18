import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { BusinessCard } from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import { BusinessCardSkeleton } from "@aqui-suena/ui/player-landing/components/sidebar/business-card-skeleton";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { SEARCH_DEBOUNCE_MS } from "@aqui-suena/ui/search/constants";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import { FittedText } from "@aqui-suena/ui/shared/fitted-text";
import { useViewportHeight } from "@aqui-suena/ui/shared/hooks/use-viewport-height";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { fitSkeletonCount } from "@aqui-suena/ui/shared/skeleton-fit";
import {
  SupportChatConversation,
  type SupportChatConversationProps,
} from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import { useRef, useState } from "react";
import { type GetRef, isWeb, ScrollView, type TamaguiElement, XStack, YStack } from "tamagui";

export type SupportChatScreenProps = Pick<
  SupportChatConversationProps,
  "onClose" | "onOpenLink" | "send" | "pickImage" | "chat" | "credentials" | "loadHistory"
> & {
  onSelectBusiness?: (businessId: string) => void;
  contentTopPadding?: number;
};

export function SupportChatScreen({
  onClose,
  onOpenLink,
  send,
  pickImage,
  chat,
  credentials,
  loadHistory,
  onSelectBusiness,
  contentTopPadding,
}: SupportChatScreenProps) {
  const { dictionary } = useLocale();
  const viewportHeight = useViewportHeight();

  const skeletonCards = fitSkeletonCount({
    viewportHeight,
    reservedHeight: isWeb ? 360 : 420,
    itemHeight: 70,
    itemGap: 10,
    min: 2,
    max: 8,
    fallback: 3,
  });

  const [query, setQuery] = useState("");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, SEARCH_DEBOUNCE_MS);
  const searching = trimmed.length > 0;
  const waiting = searching && debounced !== trimmed;
  const search = useBusinessSearch({ q: debounced }, { enabled: searching });
  const resultsScrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const resultsHoverRef = useRef<TamaguiElement>(null);

  const resultsWebScrollbar = useHoverScrollbar({
    scrollRef: resultsScrollRef,
    hoverRef: resultsHoverRef,
    orientation: "vertical",
    enabled: isWeb,
    refreshKey: searching,
  });

  const resultsNativeScrollbar = useNativeScrollbar({
    enabled: !isWeb,
  });

  const resultsScrollbar = isWeb ? resultsWebScrollbar : resultsNativeScrollbar;
  const results = search.data ?? [];
  const selectedId = selectedBusinessId;
  const loading = searching && (waiting || search.isPending);

  const status =
    searching && !loading
      ? buildSearchStatus({
          dictionary,
          results,
          categoryLabel: null,
          isError: search.isError,
        })
      : null;

  return (
    <PlayerDockLayout contentTopPadding={contentTopPadding} player={<PersistentPlayer />}>
      <YStack flex={1} minH={0} gap={10} px={12}>
        <SearchField value={query} onChange={setQuery} onClear={() => setQuery("")} />

        <YStack flex={1} minH={0} display={searching ? "none" : "flex"}>
          <SupportChatConversation
            variant="screen"
            onClose={onClose}
            onOpenLink={onOpenLink}
            send={send}
            pickImage={pickImage}
            chat={chat}
            credentials={credentials}
            loadHistory={loadHistory}
          />
        </YStack>

        {searching ? (
          <YStack flex={1} minH={0} gap={10}>
            {loading ? (
              <Skeleton width={140} height={12} testID="support-chat-search-loading" />
            ) : null}
            {!loading && status !== null ? (
              <XStack width="100%" minW={0}>
                <FittedText
                  testID="support-chat-search-status"
                  text={status}
                  maxFontSize={13}
                  minFontSize={9}
                  color="muted"
                  fontWeight="600"
                />
              </XStack>
            ) : null}
            <YStack
              ref={resultsHoverRef}
              position="relative"
              flex={1}
              minH={0}
              style={{ paddingRight: 8 }}
            >
              <ScrollView
                ref={resultsScrollRef}
                testID="support-chat-results-scroll"
                flex={1}
                minH={0}
                showsVerticalScrollIndicator={false}
                {...(isWeb ? {} : resultsNativeScrollbar.handlers)}
              >
                <YStack gap={10} pb={16}>
                  {loading
                    ? Array.from({ length: skeletonCards }, (_, index) => (
                        <BusinessCardSkeleton key={index} />
                      ))
                    : results.map((item) => (
                        <BusinessCard
                          key={item.id}
                          item={item}
                          selected={item.id === selectedId}
                          product={item.product}
                          query={trimmed}
                          onPress={() => {
                            setSelectedBusinessId(item.id);
                            onSelectBusiness?.(item.id);
                          }}
                        />
                      ))}
                </YStack>
              </ScrollView>
              <ScrollbarThumb
                testID="support-chat-results-scroll-thumb"
                orientation="vertical"
                geometry={resultsScrollbar.geometry}
                visible={resultsScrollbar.visible}
                dragging={resultsScrollbar.dragging}
                thumbRef={resultsScrollbar.thumbRef}
              />
            </YStack>
          </YStack>
        ) : null}
      </YStack>
    </PlayerDockLayout>
  );
}
