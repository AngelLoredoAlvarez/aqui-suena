import type {
  AppendSupportTurnInput,
  CreateSupportConversationInput,
  ListRecentMessagesInput,
  SupportConversation,
  SupportConversationRepository,
  SupportMessage,
} from "@aqui-suena/api/domain/support/conversation/support-conversation";

export class InMemorySupportConversations implements SupportConversationRepository {
  private readonly conversations: SupportConversation[] = [];
  private readonly messages: SupportMessage[] = [];

  async create(input: CreateSupportConversationInput): Promise<SupportConversation> {
    const conversation: SupportConversation = {
      id: input.id,
      accountId: input.accountId,
      tokenHash: input.tokenHash,
      locale: input.locale,
      status: input.status ?? "active",
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      lastMessageAt: input.createdAt,
      expiresAt: input.expiresAt,
    };

    this.conversations.push(conversation);

    return conversation;
  }

  async findById(id: string): Promise<SupportConversation | null> {
    return this.conversations.find((conversation) => conversation.id === id) ?? null;
  }

  async countMessages(conversationId: string): Promise<number> {
    return this.messages.filter((message) => message.conversationId === conversationId).length;
  }

  async listRecentMessages(input: ListRecentMessagesInput): Promise<SupportMessage[]> {
    return this.messages
      .filter((message) => message.conversationId === input.conversationId)
      .slice(-input.limit);
  }

  async appendTurn(input: AppendSupportTurnInput): Promise<void> {
    this.messages.push(
      {
        id: input.user.id,
        conversationId: input.conversationId,
        role: "user",
        content: input.user.content,
        links: [],
        createdAt: input.user.createdAt,
      },
      {
        id: input.assistant.id,
        conversationId: input.conversationId,
        role: "assistant",
        content: input.assistant.content,
        links: input.assistant.links,
        createdAt: input.assistant.createdAt,
      },
    );

    this.touch(input.conversationId, input.lastMessageAt, input.expiresAt);
  }

  async deleteExpired(now: Date): Promise<number> {
    const expired = new Set(
      this.conversations
        .filter((conversation) => conversation.expiresAt.getTime() <= now.getTime())
        .map((conversation) => conversation.id),
    );

    this.remove(expired);

    return expired.size;
  }

  async deleteForAccount(accountId: string): Promise<number> {
    const owned = new Set(
      this.conversations
        .filter((conversation) => conversation.accountId === accountId)
        .map((conversation) => conversation.id),
    );

    this.remove(owned);

    return owned.size;
  }

  private touch(conversationId: string, lastMessageAt: Date, expiresAt: Date): void {
    const index = this.conversations.findIndex(
      (conversation) => conversation.id === conversationId,
    );
    const current = this.conversations[index];

    if (current === undefined) {
      return;
    }

    this.conversations[index] = {
      ...current,
      updatedAt: lastMessageAt,
      lastMessageAt,
      expiresAt,
    };
  }

  private remove(ids: ReadonlySet<string>): void {
    for (let index = this.conversations.length - 1; index >= 0; index -= 1) {
      const conversation = this.conversations[index];

      if (conversation !== undefined && ids.has(conversation.id)) {
        this.conversations.splice(index, 1);
      }
    }

    for (let index = this.messages.length - 1; index >= 0; index -= 1) {
      const message = this.messages[index];

      if (message !== undefined && ids.has(message.conversationId)) {
        this.messages.splice(index, 1);
      }
    }
  }
}
