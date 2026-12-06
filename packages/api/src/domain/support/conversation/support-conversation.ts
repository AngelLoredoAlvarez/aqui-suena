import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";

export type SupportConversationStatus = "active" | "expired";

export type SupportConversation = {
  readonly id: string;
  readonly accountId: string | null;
  readonly tokenHash: string | null;
  readonly locale: string;
  readonly status: SupportConversationStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly lastMessageAt: Date;
  readonly expiresAt: Date;
};

export type CreateSupportConversationInput = {
  readonly id: string;
  readonly accountId: string | null;
  readonly tokenHash: string;
  readonly locale: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly status?: SupportConversationStatus;
};

export type SupportMessageRole = "user" | "assistant";

export type SupportMessage = {
  readonly id: string;
  readonly conversationId: string;
  readonly role: SupportMessageRole;
  readonly content: string;
  readonly links: readonly SupportLink[];
  readonly createdAt: Date;
};

export type AppendSupportTurnInput = {
  readonly conversationId: string;
  readonly user: {
    readonly id: string;
    readonly content: string;
    readonly createdAt: Date;
  };
  readonly assistant: {
    readonly id: string;
    readonly content: string;
    readonly links: readonly SupportLink[];
    readonly createdAt: Date;
  };
  readonly lastMessageAt: Date;
  readonly expiresAt: Date;
};

export type ListRecentMessagesInput = {
  readonly conversationId: string;
  readonly limit: number;
};

export interface SupportConversationRepository {
  create(input: CreateSupportConversationInput): Promise<SupportConversation>;
  findById(id: string): Promise<SupportConversation | null>;
  countMessages(conversationId: string): Promise<number>;
  listRecentMessages(input: ListRecentMessagesInput): Promise<SupportMessage[]>;
  appendTurn(input: AppendSupportTurnInput): Promise<void>;
  deleteExpired(now: Date): Promise<number>;
  deleteForAccount(accountId: string): Promise<number>;
}
