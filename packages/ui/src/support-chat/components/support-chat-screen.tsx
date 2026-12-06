import { useLocale } from "@aqui-suena/ui/i18n";
import { PersistentPlayer } from "@aqui-suena/ui/player-landing/components/persistent-player";
import { PlayerDockLayout } from "@aqui-suena/ui/player-landing/components/player-dock-layout";
import { BusinessCard } from "@aqui-suena/ui/player-landing/components/sidebar/business-card";
import { SearchField } from "@aqui-suena/ui/player-landing/components/sidebar/search-field";
import { useBusinessSearch } from "@aqui-suena/ui/search/hooks/use-business-search";
import { useDebouncedValue } from "@aqui-suena/ui/search/hooks/use-debounced-value";
import { buildSearchStatus } from "@aqui-suena/ui/search/search-status";
import {
  SupportChatConversation,
  type SupportChatConversationProps,
} from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import { useState } from "react";
import { ScrollView, Text, YStack } from "tamagui";

export type SupportChatScreenProps = Pick<
  SupportChatConversationProps,
  "onClose" | "onOpenLink" | "send" | "pickImage" | "chat" | "credentials" | "loadHistory"
> & {
  onSelectBusiness?: (businessId: string) => void;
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
}: SupportChatScreenProps) {
  const { dictionary } = useLocale();
  const [query, setQuery] = useState("");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, 300);
  const searching = trimmed.length > 0;
  const waiting = searching && debounced !== trimmed;
  const search = useBusinessSearch({ q: debounced, limit: 20 }, { enabled: searching });
  const results = search.data ?? [];
  const selectedId = selectedBusinessId;
  const status = searching
    ? buildSearchStatus({
        dictionary,
        results,
        categoryLabel: null,
        waiting,
        isPending: search.isPending,
        isError: search.isError,
      })
    : null;

  return (
    <PlayerDockLayout player={<PersistentPlayer />}>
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
            <Text
              testID="support-chat-search-status"
              role="status"
              color="muted"
              fontSize={13}
              fontWeight="600"
            >
              {status}
            </Text>
            <ScrollView flex={1} minH={0} showsVerticalScrollIndicator={false}>
              <YStack gap={10} pb={16}>
                {results.map((item) => (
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
          </YStack>
        ) : null}
      </YStack>
    </PlayerDockLayout>
  );
}
