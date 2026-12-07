import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";
import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import type { SupportConversationRepository } from "@aqui-suena/api/domain/support/conversation/support-conversation";
import {
  SupportConversationAccess,
  type SupportConversationActor,
} from "@aqui-suena/api/domain/support/conversation/support-conversation-access";

export const DEFAULT_HISTORY_LIMIT = 20;
export const MAX_HISTORY_LIMIT = 50;

export type SupportHistoryMessage = {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly links: readonly SupportLink[];
  readonly createdAt: Date;
};

export type GetSupportHistoryInput = {
  readonly conversation: {
    readonly conversationId: string;
    readonly conversationToken?: string;
  };
  readonly actor?: SupportConversationActor;
  readonly limit?: number;
};

export type GetSupportHistoryResult =
  | { readonly status: "ok"; readonly messages: readonly SupportHistoryMessage[] }
  | { readonly status: "not_found" };

export type GetSupportHistoryDeps = {
  readonly conversations: SupportConversationRepository;
  readonly access?: Pick<SupportConversationAccess, "load">;
  readonly now?: () => Date;
};

export class GetSupportHistory {
  private readonly access: Pick<SupportConversationAccess, "load">;

  constructor(private readonly deps: GetSupportHistoryDeps) {
    this.access =
      deps.access ??
      new SupportConversationAccess({ conversations: deps.conversations, now: deps.now });
  }

  async execute(input: GetSupportHistoryInput): Promise<GetSupportHistoryResult> {
    const conversation = await this.access.load(
      {
        conversationId: input.conversation.conversationId,
        ...(input.conversation.conversationToken === undefined
          ? {}
          : { token: input.conversation.conversationToken }),
      },
      input.actor ?? {},
    );

    if (conversation === null) {
      return { status: "not_found" };
    }

    const messages = await this.deps.conversations.listRecentMessages({
      conversationId: conversation.id,
      limit: this.limit(input.limit),
    });

    return {
      status: "ok",
      messages: messages.map((message) => ({
        id: message.id,
        role: message.role,
        content:
          message.role === "assistant" ? formatSupportReply(message.content) : message.content,
        links: message.links,
        createdAt: message.createdAt,
      })),
    };
  }

  private limit(requested: number | undefined): number {
    if (requested === undefined || !Number.isFinite(requested)) {
      return DEFAULT_HISTORY_LIMIT;
    }

    return Math.min(Math.max(Math.trunc(requested), 1), MAX_HISTORY_LIMIT);
  }
}
