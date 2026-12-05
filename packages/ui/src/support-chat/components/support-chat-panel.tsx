import {
  SupportChatConversation,
  type SupportChatConversationProps,
} from "@aqui-suena/ui/support-chat/components/support-chat-conversation";
import type { ChatLink } from "@aqui-suena/ui/support-chat/hooks/use-support-chat";

export type SupportChatPanelProps = Pick<
  SupportChatConversationProps,
  "onClose" | "onOpenLink" | "send" | "pickImage" | "chat"
>;

export function SupportChatPanel({
  onClose,
  onOpenLink,
  send,
  pickImage,
  chat,
}: SupportChatPanelProps) {
  return (
    <SupportChatConversation
      variant="panel"
      onClose={onClose}
      onOpenLink={onOpenLink}
      send={send}
      pickImage={pickImage}
      chat={chat}
    />
  );
}

export type { ChatLink };
