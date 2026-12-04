import type { SupportChatResult } from "@aqui-suena/api/client";
import type { SupportedLocale } from "@aqui-suena/ui/i18n";
import { useRef, useState } from "react";

export type ChatLink = SupportChatResult["links"][number];

export type SupportChatImage = {
  readonly mime: "image/jpeg" | "image/png" | "image/webp";
  readonly data: string;
};

export type ChatMessage = {
  readonly id: string;
  readonly role: "assistant" | "user";
  readonly text: string;
  readonly links: readonly ChatLink[];
  readonly hasImage: boolean;
};

export type SupportChatSend = (input: {
  message: string;
  locale: SupportedLocale;
  image?: SupportChatImage;
}) => Promise<SupportChatResult>;

export type SupportChatController = {
  readonly messages: readonly ChatMessage[];
  readonly pending: boolean;
  readonly error: boolean;
  readonly sendMessage: (raw: string, image?: SupportChatImage) => Promise<void>;
};

export function useSupportChat({
  send,
  greeting,
  locale,
}: {
  send: SupportChatSend;
  greeting: string;
  locale: SupportedLocale;
}) {
  const nextId = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "greeting", role: "assistant", text: greeting, links: [], hasImage: false },
  ]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const pendingRef = useRef(false);

  const sendMessage = async (raw: string, image?: SupportChatImage): Promise<void> => {
    const message = raw.trim();

    if (message.length === 0 || pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(false);

    const userId = `user-${nextId.current}`;
    nextId.current += 1;
    setMessages((current) => [
      ...current,
      { id: userId, role: "user", text: message, links: [], hasImage: image !== undefined },
    ]);

    try {
      const result = await send({
        message,
        locale,
        ...(image === undefined ? {} : { image }),
      });
      const assistantId = `assistant-${nextId.current}`;
      nextId.current += 1;
      setMessages((current) => [
        ...current,
        {
          id: assistantId,
          role: "assistant",
          text: result.reply,
          links: result.links,
          hasImage: false,
        },
      ]);
    } catch {
      setError(true);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  return { messages, pending, error, sendMessage };
}
