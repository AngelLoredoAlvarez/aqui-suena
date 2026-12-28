import { fetchSupportHistory, sendSupportChat } from "@aqui-suena/api/client/support-chat";
import { type Dictionary, type SupportedLocale, useLocale } from "@aqui-suena/ui/i18n";
import { Icon, type IconName } from "@aqui-suena/ui/shared";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { Skeleton } from "@aqui-suena/ui/shared/skeleton";
import { ChipsScroller } from "@aqui-suena/ui/support-chat/components/chips-scroller";
import { scrollChatToEnd } from "@aqui-suena/ui/support-chat/components/support-chat-scroll";
import { SupportChatMessagesSkeleton } from "@aqui-suena/ui/support-chat/components/support-chat-skeleton";
import { parseSupportMessageBlocks } from "@aqui-suena/ui/support-chat/components/support-message-blocks";
import { SupportMessageText } from "@aqui-suena/ui/support-chat/components/support-message-text";
import { SupportMoreCard } from "@aqui-suena/ui/support-chat/components/support-more-card";
import { SupportReplySuggestions } from "@aqui-suena/ui/support-chat/components/support-reply-suggestions";
import { SupportSuggestionButton } from "@aqui-suena/ui/support-chat/components/support-suggestion-button";
import type { SupportCredentialStore } from "@aqui-suena/ui/support-chat/credential-store";
import type {
  ChatLink,
  ChatMessage,
  SupportChatController,
  SupportChatHistoryLoader,
  SupportChatImage,
  SupportChatSend,
} from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { useSupportChat } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";
import { formatSupportMessageTimestamp } from "@aqui-suena/ui/support-chat/message-timestamp";
import { supportSuggestionChips } from "@aqui-suena/ui/support-chat/suggestions";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import {
  Button,
  type GetRef,
  Input,
  isWeb,
  ScrollView,
  type TamaguiElement,
  Text,
  useMedia,
  View,
  XStack,
  YStack,
} from "tamagui";

type ScrollViewElement = GetRef<typeof ScrollView>;

const MAX_VISIBLE_LINK_CARDS = 3;

export type SupportChatVariant = "panel" | "screen";

export type SupportChatConversationProps = {
  variant: SupportChatVariant;
  onClose?: () => void;
  onOpenLink: (link: ChatLink) => void;
  send?: SupportChatSend;
  pickImage?: () => Promise<SupportChatImage | null>;
  chat?: SupportChatController;
  credentials?: SupportCredentialStore;
  loadHistory?: SupportChatHistoryLoader;
};

function initials(label: string): string {
  return label
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function linkIcon(kind: ChatLink["kind"]): IconName {
  return kind === "flyer" ? "image" : "store";
}

function linkKey(link: ChatLink): string {
  return link.productId ?? link.flyerId ?? link.businessId;
}

function SupportLinkCard({
  link,
  onPress,
  kindLabel,
}: {
  link: ChatLink;
  onPress: () => void;
  kindLabel: string;
}) {
  return (
    <Button
      testID={`support-chat-link-${link.kind}-${linkKey(link)}`}
      type="button"
      self="flex-start"
      maxW="100%"
      minH={64}
      p={10}
      gap={10}
      items="center"
      justify="flex-start"
      bg="surface2"
      borderWidth={1}
      borderColor="borderColor"
      rounded={16}
      onPress={onPress}
    >
      <YStack
        width={44}
        height={44}
        shrink={0}
        bg="surface"
        rounded={12}
        items="center"
        justify="center"
      >
        {initials(link.label).length > 0 ? (
          <Text color="text" fontWeight="700" fontSize={14}>
            {initials(link.label)}
          </Text>
        ) : (
          <Icon name={linkIcon(link.kind)} size={20} tone="muted" />
        )}
      </YStack>
      <YStack shrink={1} minW={0} gap={2} items="flex-start">
        <Text color="text" fontWeight="700" fontSize={14} numberOfLines={1} shrink={1}>
          {link.label}
        </Text>
        <Text color="muted" fontSize={12} numberOfLines={1} shrink={1}>
          {kindLabel}
        </Text>
      </YStack>
      <Icon name="chevron-right" size={18} tone="muted" />
    </Button>
  );
}

function SupportMessageBubble({
  message,
  dictionary,
  locale,
  kindLabels,
  onOpenLink,
}: {
  message: ChatMessage;
  dictionary: Dictionary;
  locale: SupportedLocale;
  kindLabels: Record<ChatLink["kind"], string>;
  onOpenLink: (link: ChatLink) => void;
}) {
  const isUser = message.role === "user";
  const timestamp = formatSupportMessageTimestamp(message.createdAt, locale);

  const hasLinks = message.links.length > 0;

  const isWideAssistant = !isUser && hasLinks;

  const blocks = parseSupportMessageBlocks(message.text);

  const businessNames = new Set(
    blocks.flatMap((block) =>
      block.kind === "business-list"
        ? block.items.map((item) => item.name.toLocaleLowerCase())
        : [],
    ),
  );

  const hasFeaturedBusinesses = blocks.some(
    (block) => block.kind === "business-list" && block.items.some((item) => item.featured === true),
  );

  const representedBusinessIds = new Set(
    message.links
      .filter((link) => businessNames.has(link.label.toLocaleLowerCase()))
      .map((link) => link.businessId),
  );

  const seenLinkBusinesses = new Set<string>();

  const remainingLinks = message.links.filter((link) => {
    if (hasFeaturedBusinesses && link.channel === "highlighted") {
      return false;
    }

    if (representedBusinessIds.has(link.businessId)) {
      return false;
    }

    if (businessNames.has(link.label.toLocaleLowerCase())) {
      return false;
    }

    if (seenLinkBusinesses.has(link.businessId)) {
      return false;
    }

    seenLinkBusinesses.add(link.businessId);

    return true;
  });

  const [showAllLinks, setShowAllLinks] = useState(false);

  const hasOverflowLinks = remainingLinks.length > MAX_VISIBLE_LINK_CARDS;

  const visibleLinks = showAllLinks
    ? remainingLinks
    : remainingLinks.slice(0, MAX_VISIBLE_LINK_CARDS);

  const allLinksAreBusiness = remainingLinks.every((link) => link.kind === "business");

  const moreLabel = allLinksAreBusiness ? dictionary.viewAllBusinesses : dictionary.viewAllLinks;

  return (
    <YStack
      self={isUser ? "flex-end" : "flex-start"}
      maxW={isWideAssistant ? "100%" : "88%"}
      width={isWideAssistant ? "100%" : undefined}
      gap={4}
      items={isUser ? "flex-end" : "flex-start"}
    >
      <YStack
        testID={`support-chat-message-${message.id}`}
        width={isWideAssistant ? "100%" : undefined}
        gap={8}
        p={10}
        bg={isUser ? "accent" : "surface2"}
        rounded={16}
        borderTopLeftRadius={isUser ? 16 : 0}
        borderTopRightRadius={isUser ? 0 : 16}
      >
        {message.hasImage ? (
          <Text color={isUser ? "onAccent" : "muted"} fontSize={12}>
            {dictionary.assistantImageAttached}
          </Text>
        ) : null}
        {isUser ? (
          <Text color="onAccent" fontSize={14} lineHeight={1.4} style={{ textAlign: "justify" }}>
            {message.text}
          </Text>
        ) : (
          <SupportMessageText text={message.text} links={message.links} onOpenLink={onOpenLink} />
        )}
        {visibleLinks.map((link) => (
          <SupportLinkCard
            key={`${message.id}-${link.kind}-${linkKey(link)}`}
            link={link}
            kindLabel={kindLabels[link.kind]}
            onPress={() => onOpenLink(link)}
          />
        ))}
        {hasOverflowLinks && !showAllLinks ? (
          <SupportMoreCard
            testID="support-chat-more-links"
            label={moreLabel}
            hiddenCount={remainingLinks.length - MAX_VISIBLE_LINK_CARDS}
            onPress={() => setShowAllLinks(true)}
          />
        ) : null}
        {!isUser && hasLinks ? (
          <Text color="muted" fontSize={12} lineHeight={1.4}>
            {dictionary.assistantDisclaimer}
          </Text>
        ) : null}
      </YStack>
      {timestamp !== null ? (
        <Text
          testID={`support-chat-message-timestamp-${message.id}`}
          color="muted"
          fontSize={11}
          lineHeight={1.2}
        >
          {timestamp}
        </Text>
      ) : null}
    </YStack>
  );
}

function SupportChatComposer({
  dictionary,
  chipsRow,
  draft,
  onDraftChange,
  pendingImage,
  onRemoveImage,
  imageError,
  canAttach,
  onAttach,
  pending,
  onSubmit,
}: {
  dictionary: Dictionary;
  chipsRow: ReactNode;
  draft: string;
  onDraftChange: (text: string) => void;
  pendingImage: SupportChatImage | null;
  onRemoveImage: () => void;
  imageError: boolean;
  canAttach: boolean;
  onAttach: () => void;
  pending: boolean;
  onSubmit: () => void;
}) {
  return (
    <YStack testID="support-chat-composer-group" shrink={0} gap={6}>
      {chipsRow}

      {pendingImage !== null ? (
        <XStack
          testID="support-chat-image-preview"
          shrink={0}
          gap={8}
          items="center"
          self="flex-start"
          px={12}
          py={6}
          bg="surface2"
          borderWidth={1}
          borderColor="borderColor"
          rounded={999}
        >
          <Icon name="image" size={16} tone="accent" />
          <Text color="text" fontSize={12} fontWeight="600">
            {dictionary.assistantImageAttached}
          </Text>
          <Button
            testID="support-chat-image-remove"
            type="button"
            aria-label={dictionary.assistantRemoveImage}
            width={24}
            height={24}
            px={0}
            bg="transparent"
            borderWidth={0}
            onPress={onRemoveImage}
          >
            <Icon name="x" size={14} tone="muted" />
          </Button>
        </XStack>
      ) : null}

      {imageError ? (
        <Text testID="support-chat-image-error" role="alert" color="error" fontSize={13}>
          {dictionary.assistantError}
        </Text>
      ) : null}

      <XStack shrink={0} gap={8} items="center">
        {canAttach ? (
          <Button
            testID="support-chat-attach"
            type="button"
            aria-label={dictionary.assistantAttach}
            width={52}
            height={52}
            px={0}
            bg="surface2"
            borderWidth={1}
            borderColor="borderColor"
            rounded={999}
            onPress={onAttach}
          >
            <Icon name="image" size={22} tone="text" />
          </Button>
        ) : null}
        <XStack flex={1} minW={0} items="center" height={52} px={16} bg="surface2" rounded={999}>
          <Input
            testID="support-chat-input"
            aria-label={dictionary.assistantPlaceholder}
            placeholder={dictionary.assistantPlaceholder}
            placeholderTextColor="muted"
            value={draft}
            onChangeText={onDraftChange}
            onSubmitEditing={onSubmit}
            flex={1}
            height={48}
            minW={0}
            bg="transparent"
            color="text"
            fontSize={15}
            borderWidth={0}
            outlineWidth={0}
            rounded={0}
          />
        </XStack>
        <Button
          testID="support-chat-send"
          type="button"
          aria-label={dictionary.assistantSend}
          width={52}
          height={52}
          px={0}
          bg="accent"
          rounded={999}
          disabled={pending}
          items="center"
          justify="center"
          onPress={onSubmit}
        >
          <Icon name="send" size={22} tone="onAccent" />
        </Button>
      </XStack>
    </YStack>
  );
}

export function SupportChatConversation({
  variant,
  onClose,
  onOpenLink,
  send = (input) => sendSupportChat(input),
  pickImage,
  chat: injectedChat,
  credentials,
  loadHistory = (input) => fetchSupportHistory(input),
}: SupportChatConversationProps) {
  const { dictionary, locale } = useLocale();
  const media = useMedia();
  const showChips = !media.md;
  const ownChat = useSupportChat({
    send,
    greeting: dictionary.assistantGreeting,
    locale,
    ...(credentials === undefined ? {} : { credentials }),
    loadHistory,
  });
  const chat = injectedChat ?? ownChat;
  const { messages, pending, restoring, error, sendMessage } = chat;
  const [draft, setDraft] = useState("");
  const [pendingImage, setPendingImage] = useState<SupportChatImage | null>(null);
  const [imageError, setImageError] = useState(false);
  const logScrollRef = useRef<ScrollViewElement>(null);
  const logHoverRef = useRef<TamaguiElement>(null);
  const logScrollbar = useHoverScrollbar({
    scrollRef: logScrollRef,
    hoverRef: logHoverRef,
    orientation: "vertical",
  });
  const nativeScrollbar = useNativeScrollbar({ enabled: !isWeb });

  useEffect(() => {
    scrollChatToEnd(logScrollRef.current);
  }, [messages.length, pending, error]);

  const chips = supportSuggestionChips(dictionary).map((suggestion, index) => (
    <SupportSuggestionButton
      key={`${suggestion.label}-${index}`}
      testID={`support-chat-suggestion-${index}`}
      label={suggestion.label}
      onPress={() => sendSuggestion(suggestion.prompt)}
    />
  ));

  const kindLabels: Record<ChatLink["kind"], string> = {
    business: dictionary.linkKindBusiness,
    product: dictionary.linkKindProduct,
    flyer: dictionary.linkKindFlyer,
  };

  const submit = (): void => {
    if (draft.trim().length === 0) {
      return;
    }

    const value = draft;
    const image = pendingImage;
    setDraft("");
    setPendingImage(null);
    void sendMessage(value, image ?? undefined);
  };

  const attach = async (): Promise<void> => {
    if (pickImage === undefined) {
      return;
    }

    setImageError(false);

    try {
      const image = await pickImage();

      if (image !== null) {
        setPendingImage(image);
      }
    } catch {
      setImageError(true);
    }
  };

  const sendSuggestion = (suggestion: string): void => {
    void sendMessage(suggestion);
  };

  let chipsRow: ReactNode = null;

  if (showChips) {
    chipsRow = <ChipsScroller>{chips}</ChipsScroller>;
  }

  return (
    <YStack
      testID="support-chat"
      flex={1}
      minH={0}
      gap={12}
      p={variant === "panel" ? 20 : 0}
      bg={variant === "panel" ? "surface" : "transparent"}
      borderWidth={variant === "panel" ? 1 : 0}
      borderColor="borderColor"
      rounded={variant === "panel" ? 28 : 0}
      overflow="hidden"
    >
      <XStack shrink={0} gap={12} items="center">
        <YStack
          width={40}
          height={40}
          shrink={0}
          bg="accent"
          rounded={999}
          items="center"
          justify="center"
        >
          <Icon name="sparkles" size={22} tone="onAccent" />
        </YStack>
        <YStack flex={1} minW={0}>
          <Text color="text" fontWeight="700" fontSize={18}>
            {dictionary.assistant}
          </Text>
          <XStack items="center" gap={6}>
            <View width={6} height={6} bg="ok" rounded={999} />
            <Text color="muted" fontSize={12} numberOfLines={1}>
              {dictionary.assistantSubtitle}
            </Text>
          </XStack>
        </YStack>
        {variant === "panel" ? (
          <Button
            testID="support-chat-close"
            type="button"
            aria-label={dictionary.assistantClose}
            width={44}
            height={44}
            px={0}
            bg="transparent"
            borderWidth={0}
            onPress={onClose}
          >
            <Icon name="x" size={22} tone="text" />
          </Button>
        ) : null}
      </XStack>

      <YStack
        ref={logHoverRef}
        testID="support-chat-log"
        role="log"
        aria-live="polite"
        position="relative"
        flex={1}
        minH={0}
        gap={10}
      >
        <ScrollView
          ref={logScrollRef}
          testID="support-chat-scroll"
          className="hide-native-scrollbar"
          flex={1}
          minH={0}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          {...(isWeb ? {} : nativeScrollbar.handlers)}
        >
          <YStack gap={10} pb={8}>
            {restoring ? (
              <SupportChatMessagesSkeleton />
            ) : (
              messages.map((message, index) => {
                const suggestions =
                  index === messages.length - 1 && message.role === "assistant"
                    ? (message.suggestions ?? [])
                    : [];

                return (
                  <Fragment key={message.id}>
                    <SupportMessageBubble
                      message={message}
                      dictionary={dictionary}
                      locale={locale}
                      kindLabels={kindLabels}
                      onOpenLink={onOpenLink}
                    />
                    {suggestions.length > 0 ? (
                      <SupportReplySuggestions
                        suggestions={suggestions}
                        label={dictionary.assistantSuggestionsLabel}
                        disabled={pending}
                        onSelect={sendSuggestion}
                      />
                    ) : null}
                  </Fragment>
                );
              })
            )}
            {pending ? (
              <YStack
                testID="support-chat-pending"
                aria-label={dictionary.assistantThinking}
                self="flex-start"
                gap={6}
                p={10}
                bg="surface2"
                rounded={16}
                width="70%"
                maxW={320}
              >
                <Skeleton height={12} rounded={6} />
                <Skeleton width="65%" height={12} rounded={6} />
              </YStack>
            ) : null}
            {error ? (
              <Text testID="support-chat-error" role="alert" color="error" fontSize={13}>
                {dictionary.assistantError}
              </Text>
            ) : null}
          </YStack>
        </ScrollView>
        <ScrollbarThumb
          testID="support-chat-scroll-thumb"
          orientation="vertical"
          geometry={isWeb ? logScrollbar.geometry : nativeScrollbar.geometry}
          visible={isWeb ? logScrollbar.visible : nativeScrollbar.visible}
          dragging={isWeb ? logScrollbar.dragging : nativeScrollbar.dragging}
          thumbRef={isWeb ? logScrollbar.thumbRef : nativeScrollbar.thumbRef}
        />
      </YStack>

      <SupportChatComposer
        dictionary={dictionary}
        chipsRow={chipsRow}
        draft={draft}
        onDraftChange={setDraft}
        pendingImage={pendingImage}
        onRemoveImage={() => setPendingImage(null)}
        imageError={imageError}
        canAttach={pickImage !== undefined}
        onAttach={() => void attach()}
        pending={pending}
        onSubmit={submit}
      />
    </YStack>
  );
}
