import type { SupportChatResult } from "@aqui-suena/api/client/support-chat";
import type { SupportedLocale } from "@aqui-suena/ui/i18n";
import type {
  SupportConversationCredential,
  SupportCredentialStore,
} from "@aqui-suena/ui/support-chat/credential-store";
import { useEffect, useRef, useState } from "react";

export type ChatLink = SupportChatResult["links"][number];
export type ChatSuggestion = NonNullable<SupportChatResult["suggestions"]>[number];

export type SupportChatImage = {
  readonly mime: "image/jpeg" | "image/png" | "image/webp";
  readonly data: string;
};

export type ChatMessage = {
  readonly id: string;
  readonly role: "assistant" | "user";
  readonly text: string;
  readonly links: readonly ChatLink[];
  readonly suggestions?: readonly ChatSuggestion[];
  readonly hasImage: boolean;
  readonly createdAt: string;
};

export type SupportChatHistoryInput = {
  readonly conversationId: string;
  readonly conversationToken: string;
  readonly limit?: number;
};

export type SupportChatHistoryMessage = {
  readonly id: string;
  readonly role: "assistant" | "user";
  readonly content: string;
  readonly links: readonly ChatLink[];
  readonly createdAt: string;
};

export type SupportChatHistory = {
  readonly messages: readonly SupportChatHistoryMessage[];
};

export type SupportChatHistoryLoader = (
  input: SupportChatHistoryInput,
) => Promise<SupportChatHistory>;

export type SupportChatSend = (input: {
  message: string;
  locale: SupportedLocale;
  image?: SupportChatImage;
  conversationId?: string;
  conversationToken?: string;
}) => Promise<SupportChatResult>;

export type SupportChatController = {
  readonly messages: readonly ChatMessage[];
  readonly pending: boolean;
  readonly restoring: boolean;
  readonly error: boolean;
  readonly sendMessage: (raw: string, image?: SupportChatImage) => Promise<void>;
};

function isNotFound(error: unknown): boolean {
  return error instanceof Error && error.message.includes("HTTP 404");
}

function isConversationLimit(error: unknown): boolean {
  return error instanceof Error && error.message.includes("Conversation message limit reached");
}

function historyMessage(message: SupportChatHistoryMessage): ChatMessage {
  return {
    id: message.id,
    role: message.role,
    text: message.content,
    links: message.links,
    hasImage: false,
    createdAt: message.createdAt,
  };
}

export function useSupportChat({
  send,
  greeting,
  locale,
  credentials,
  loadHistory,
}: {
  send: SupportChatSend;
  greeting: string;
  locale: SupportedLocale;
  credentials?: SupportCredentialStore;
  loadHistory?: SupportChatHistoryLoader;
}) {
  const nextId = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "greeting",
      role: "assistant",
      text: greeting,
      links: [],
      hasImage: false,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [pending, setPending] = useState(false);
  const [restoring, setRestoring] = useState(
    credentials !== undefined && loadHistory !== undefined,
  );
  const [error, setError] = useState(false);
  const pendingRef = useRef(false);
  const credentialRef = useRef<SupportConversationCredential | null>(null);
  const credentialsRef = useRef(credentials);
  const loadHistoryRef = useRef(loadHistory);
  const restoreRef = useRef<Promise<void> | null>(null);

  credentialsRef.current = credentials;
  loadHistoryRef.current = loadHistory;

  useEffect(() => {
    const store = credentialsRef.current;
    const loader = loadHistoryRef.current;

    if (store === undefined || loader === undefined) {
      setRestoring(false);

      return;
    }

    let cancelled = false;

    restoreRef.current = (async () => {
      const stored = await store.load();

      if (stored === null || cancelled) {
        if (!cancelled) {
          setRestoring(false);
        }

        return;
      }

      credentialRef.current = stored;

      try {
        const history = await loader({
          conversationId: stored.id,
          conversationToken: stored.token,
        });

        if (!cancelled) {
          setMessages((current) => [...current, ...history.messages.map(historyMessage)]);
        }
      } catch (historyError) {
        if (isNotFound(historyError)) {
          credentialRef.current = null;
          await store.clear();
        }
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const clearCredential = async (): Promise<void> => {
    credentialRef.current = null;
    await credentialsRef.current?.clear();
  };

  const rememberConversation = async (
    result: SupportChatResult,
    used: SupportConversationCredential | null,
  ): Promise<void> => {
    const conversation = result.conversation;

    if (conversation === undefined || conversation === null) {
      return;
    }

    const token = conversation.token ?? used?.token;

    if (token === undefined) {
      return;
    }

    const expiresAt = conversation.expiresAt ?? used?.expiresAt;

    const credential = {
      id: conversation.id,
      token,
      ...(expiresAt === undefined ? {} : { expiresAt }),
    };

    credentialRef.current = credential;
    await credentialsRef.current?.save(credential);
  };

  const sendMessage = async (raw: string, image?: SupportChatImage): Promise<void> => {
    const message = raw.trim();

    if (message.length === 0 || pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(false);

    if (restoreRef.current !== null) {
      await restoreRef.current.catch(() => {});
    }

    const userId = `user-${nextId.current}`;
    nextId.current += 1;
    const sentAt = new Date().toISOString();

    setMessages((current) => [
      ...current,
      {
        id: userId,
        role: "user",
        text: message,
        links: [],
        hasImage: image !== undefined,
        createdAt: sentAt,
      },
    ]);

    const used = credentialRef.current;
    let credentialUsed = used;

    try {
      let result: SupportChatResult;

      try {
        result = await send({
          message,
          locale,
          ...(image === undefined ? {} : { image }),
          ...(used === null ? {} : { conversationId: used.id, conversationToken: used.token }),
        });
      } catch (sendError) {
        if (used === null || !(isNotFound(sendError) || isConversationLimit(sendError))) {
          throw sendError;
        }

        await clearCredential();
        credentialUsed = null;
        result = await send({
          message,
          locale,
          ...(image === undefined ? {} : { image }),
        });
      }

      await rememberConversation(result, credentialUsed);

      const assistantId = `assistant-${nextId.current}`;
      nextId.current += 1;
      const respondedAt = new Date().toISOString();

      setMessages((current) => [
        ...current,
        {
          id: assistantId,
          role: "assistant",
          text: result.reply,
          links: result.links,
          ...(result.suggestions === undefined || result.suggestions.length === 0
            ? {}
            : { suggestions: result.suggestions }),
          hasImage: false,
          createdAt: respondedAt,
        },
      ]);
    } catch {
      setError(true);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  return { messages, pending, restoring, error, sendMessage };
}
