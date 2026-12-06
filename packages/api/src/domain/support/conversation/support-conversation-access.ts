import { verifyConversationToken } from "@aqui-suena/api/domain/support/conversation/conversation-token";
import type {
  SupportConversation,
  SupportConversationRepository,
} from "@aqui-suena/api/domain/support/conversation/support-conversation";

export type SupportConversationActor = {
  readonly accountId?: string;
};

export type SupportConversationCredentials = {
  readonly conversationId: string;
  readonly token?: string;
};

export type SupportConversationAccessDeps = {
  readonly conversations: SupportConversationRepository;
  readonly now?: () => Date;
};

export class SupportConversationAccess {
  private readonly now: () => Date;

  constructor(private readonly deps: SupportConversationAccessDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async load(
    credentials: SupportConversationCredentials,
    actor: SupportConversationActor,
  ): Promise<SupportConversation | null> {
    const conversation = await this.deps.conversations.findById(credentials.conversationId);

    if (conversation === null || !this.isUsable(conversation)) {
      return null;
    }

    if (conversation.accountId !== null) {
      return actor.accountId === conversation.accountId ? conversation : null;
    }

    if (credentials.token === undefined || conversation.tokenHash === null) {
      return null;
    }

    return (await verifyConversationToken(credentials.token, conversation.tokenHash))
      ? conversation
      : null;
  }

  private isUsable(conversation: SupportConversation): boolean {
    return (
      conversation.status === "active" && conversation.expiresAt.getTime() > this.now().getTime()
    );
  }
}
