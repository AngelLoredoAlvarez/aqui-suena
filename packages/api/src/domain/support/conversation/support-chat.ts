import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";
import type {
  AnswerSupportQuestion,
  AnswerSupportQuestionActor,
  SupportAnswer,
} from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import {
  buildConversationContext,
  MAX_CONTEXT_MESSAGES,
} from "@aqui-suena/api/domain/support/conversation/conversation-context";
import {
  createConversationToken,
  hashConversationToken,
} from "@aqui-suena/api/domain/support/conversation/conversation-token";
import type {
  SupportConversation,
  SupportConversationRepository,
} from "@aqui-suena/api/domain/support/conversation/support-conversation";
import { SupportConversationAccess } from "@aqui-suena/api/domain/support/conversation/support-conversation-access";

export const MAX_CONVERSATION_MESSAGES = 100;
export const DEFAULT_RETENTION_SECONDS = 24 * 60 * 60;

export type SupportChatCredentials = {
  readonly conversationId: string;
  readonly conversationToken?: string;
};

export type SupportChatInput = {
  readonly message: string;
  readonly locale: SupportLocale;
  readonly actor?: AnswerSupportQuestionActor;
  readonly conversation?: SupportChatCredentials;
};

export type SupportChatConversation = {
  readonly id: string;
  readonly token?: string;
  readonly expiresAt: Date;
};

export type SupportChatResult =
  | {
      readonly status: "ok";
      readonly answer: SupportAnswer;
      readonly conversation: SupportChatConversation | null;
    }
  | { readonly status: "not_found" }
  | { readonly status: "limit_reached" };

export type SupportChatFeedback = {
  recordLowConfidence(input: {
    readonly message: string;
    readonly suggestions: NonNullable<SupportAnswer["suggestions"]>;
    readonly conversationId?: string;
  }): Promise<void>;
  recordAccepted(input: {
    readonly conversationId: string;
    readonly message: string;
  }): Promise<void>;
};

export type SupportChatDeps = {
  readonly conversations: SupportConversationRepository;
  readonly answer: Pick<AnswerSupportQuestion, "execute">;
  readonly flags?: Pick<FeatureFlags, "isEnabled">;
  readonly access?: Pick<SupportConversationAccess, "load">;
  readonly feedback?: SupportChatFeedback;
  readonly now?: () => Date;
  readonly generateId?: () => string;
  readonly createToken?: () => string;
  readonly hashToken?: (token: string) => Promise<string>;
  readonly retentionSeconds?: number;
  readonly onError?: (message: string, error: unknown) => void;
};

export class SupportChat {
  private readonly now: () => Date;
  private readonly access: Pick<SupportConversationAccess, "load">;
  private readonly generateId: () => string;
  private readonly createToken: () => string;
  private readonly hashToken: (token: string) => Promise<string>;
  private readonly retentionSeconds: number;

  constructor(private readonly deps: SupportChatDeps) {
    this.now = deps.now ?? (() => new Date());
    this.access =
      deps.access ??
      new SupportConversationAccess({ conversations: deps.conversations, now: this.now });
    this.generateId = deps.generateId ?? (() => crypto.randomUUID());
    this.createToken = deps.createToken ?? createConversationToken;
    this.hashToken = deps.hashToken ?? hashConversationToken;
    this.retentionSeconds = deps.retentionSeconds ?? DEFAULT_RETENTION_SECONDS;
  }

  async execute(input: SupportChatInput): Promise<SupportChatResult> {
    if (!(await this.enabled())) {
      const answer = await this.deps.answer.execute({
        message: input.message,
        locale: input.locale,
        ...(input.actor === undefined ? {} : { actor: input.actor }),
      });

      await this.recordLowConfidence(input.message, answer.suggestions);

      return { status: "ok", answer, conversation: null };
    }

    const now = this.now();

    const resolved = await this.resolve(input);

    if (resolved.kind === "not_found") {
      return { status: "not_found" };
    }

    if (resolved.kind === "limit_reached") {
      return { status: "limit_reached" };
    }

    if (resolved.kind === "existing") {
      await this.recordAccepted(resolved.conversation.id, input.message);
    }

    const answer = await this.deps.answer.execute({
      message: input.message,
      locale: input.locale,
      ...(input.actor === undefined ? {} : { actor: input.actor }),
      history: resolved.kind === "existing" ? resolved.history : [],
    });

    if (answer.persist === false) {
      await this.recordLowConfidence(
        input.message,
        answer.suggestions,
        resolved.kind === "existing" ? resolved.conversation.id : undefined,
      );

      return {
        status: "ok",
        answer,
        conversation:
          resolved.kind === "existing"
            ? {
                id: resolved.conversation.id,
                expiresAt: resolved.conversation.expiresAt,
                ...(resolved.token === undefined ? {} : { token: resolved.token }),
              }
            : null,
      };
    }

    const expiresAt = this.expiresAt(now);
    let conversation: SupportConversation;
    let token: string | undefined;

    if (resolved.kind === "new") {
      token = this.createToken();
      conversation = await this.deps.conversations.create({
        id: this.generateId(),
        accountId: input.actor?.accountId ?? null,
        tokenHash: await this.hashToken(token),
        locale: input.locale,
        createdAt: now,
        expiresAt,
      });
    } else {
      conversation = resolved.conversation;
      token = resolved.token;
    }

    const persisted = await this.persistTurn(conversation, input.message, answer, now, expiresAt);

    if (!persisted && resolved.kind === "new") {
      await this.recordLowConfidence(input.message, answer.suggestions);

      return { status: "ok", answer, conversation: null };
    }

    await this.recordLowConfidence(input.message, answer.suggestions, conversation.id);

    return {
      status: "ok",
      answer,
      conversation: {
        id: conversation.id,
        expiresAt,
        ...(token === undefined ? {} : { token }),
      },
    };
  }

  private async resolve(input: SupportChatInput): Promise<
    | {
        kind: "existing";
        conversation: SupportConversation;
        history: ReturnType<typeof buildConversationContext>;
        token?: string;
      }
    | { kind: "new" }
    | { kind: "not_found" }
    | { kind: "limit_reached" }
  > {
    if (input.conversation === undefined) {
      return { kind: "new" };
    }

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
      return { kind: "not_found" };
    }

    const count = await this.deps.conversations.countMessages(conversation.id);

    if (count >= MAX_CONVERSATION_MESSAGES) {
      return { kind: "limit_reached" };
    }

    const messages = await this.deps.conversations.listRecentMessages({
      conversationId: conversation.id,
      limit: MAX_CONTEXT_MESSAGES,
    });

    return {
      kind: "existing",
      conversation,
      history: buildConversationContext(messages),
      ...(conversation.accountId === null && input.conversation.conversationToken !== undefined
        ? { token: input.conversation.conversationToken }
        : {}),
    };
  }

  private async persistTurn(
    conversation: SupportConversation,
    message: string,
    answer: SupportAnswer,
    now: Date,
    expiresAt: Date,
  ): Promise<boolean> {
    try {
      await this.deps.conversations.appendTurn({
        conversationId: conversation.id,
        user: {
          id: this.generateId(),
          content: message,
          createdAt: now,
        },
        assistant: {
          id: this.generateId(),
          content: answer.reply,
          links: answer.links,
          createdAt: now,
        },
        lastMessageAt: now,
        expiresAt,
      });

      return true;
    } catch (error) {
      this.report("support-chat: conversation turn persistence failed", error);

      return false;
    }
  }

  private async recordLowConfidence(
    message: string,
    suggestions: SupportAnswer["suggestions"],
    conversationId?: string,
  ): Promise<void> {
    if (this.deps.feedback === undefined || suggestions === undefined || suggestions.length === 0) {
      return;
    }

    try {
      await this.deps.feedback.recordLowConfidence({
        message,
        suggestions,
        ...(conversationId === undefined ? {} : { conversationId }),
      });
    } catch (error) {
      this.report("support-chat: feedback recording failed", error);
    }
  }

  private async recordAccepted(conversationId: string, message: string): Promise<void> {
    if (this.deps.feedback === undefined) {
      return;
    }

    try {
      await this.deps.feedback.recordAccepted({ conversationId, message });
    } catch (error) {
      this.report("support-chat: feedback acceptance failed", error);
    }
  }

  private expiresAt(now: Date): Date {
    return new Date(now.getTime() + this.retentionSeconds * 1000);
  }

  private async enabled(): Promise<boolean> {
    if (this.deps.flags === undefined) {
      return false;
    }

    try {
      return await this.deps.flags.isEnabled("supportConversations");
    } catch (error) {
      this.report("support-chat: conversation flag failed", error);

      return false;
    }
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
