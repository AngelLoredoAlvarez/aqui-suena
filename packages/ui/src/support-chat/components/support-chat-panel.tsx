import {
  SupportChatConversation,
  type SupportChatConversationProps,
} from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import type { ChatLink } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";

export type SupportChatPanelProps = Pick<
  SupportChatConversationProps,
  "onClose" | "onOpenLink" | "send" | "pickImage" | "chat" | "credentials" | "loadHistory"
>;

export function SupportChatPanel({
  onClose,
  onOpenLink,
  send,
  pickImage,
  chat,
  credentials,
  loadHistory,
}: SupportChatPanelProps) {
  return (
    <SupportChatConversation
      variant="panel"
      onClose={onClose}
      onOpenLink={onOpenLink}
      send={send}
      pickImage={pickImage}
      chat={chat}
      credentials={credentials}
      loadHistory={loadHistory}
    />
  );
}

export type { ChatLink };
