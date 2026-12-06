import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";
import type {
  AppendSupportTurnInput,
  CreateSupportConversationInput,
  ListRecentMessagesInput,
  SupportConversation,
  SupportConversationRepository,
  SupportConversationStatus,
  SupportMessage,
  SupportMessageRole,
} from "@aqui-suena/api/domain/support/conversation/support-conversation";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";

type ConversationRow = {
  id: string;
  account_id: string | null;
  token_hash: string | null;
  locale: string;
  status: string;
  created_at: number;
  updated_at: number;
  last_message_at: number;
  expires_at: number;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  links_json: string | null;
  created_at: number;
};

const CONVERSATION_COLUMNS = [
  "id",
  "account_id",
  "token_hash",
  "locale",
  "status",
  "created_at",
  "updated_at",
  "last_message_at",
  "expires_at",
].join(", ");

const MESSAGE_COLUMNS = [
  "id",
  "conversation_id",
  "role",
  "content",
  "links_json",
  "created_at",
].join(", ");

function parseLinks(value: string | null): readonly SupportLink[] {
  if (value === null) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return Array.isArray(parsed) ? (parsed as SupportLink[]) : [];
  } catch {
    return [];
  }
}

export class D1SupportConversations implements SupportConversationRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateSupportConversationInput): Promise<SupportConversation> {
    const status = input.status ?? "active";

    await this.db
      .prepare(
        `INSERT INTO support_conversations (${CONVERSATION_COLUMNS})
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        input.id,
        input.accountId,
        input.tokenHash,
        input.locale,
        status,
        toEpoch(input.createdAt),
        toEpoch(input.createdAt),
        toEpoch(input.createdAt),
        toEpoch(input.expiresAt),
      )
      .run();

    return {
      id: input.id,
      accountId: input.accountId,
      tokenHash: input.tokenHash,
      locale: input.locale,
      status,
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
      lastMessageAt: input.createdAt,
      expiresAt: input.expiresAt,
    };
  }

  async findById(id: string): Promise<SupportConversation | null> {
    const row = await this.db
      .prepare(`SELECT ${CONVERSATION_COLUMNS} FROM support_conversations WHERE id = ?`)
      .bind(id)
      .first();

    return row === null ? null : this.mapConversation(row as ConversationRow);
  }

  async countMessages(conversationId: string): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS count FROM support_messages WHERE conversation_id = ?")
      .bind(conversationId)
      .first<{ count: number }>();

    return row?.count ?? 0;
  }

  async listRecentMessages(input: ListRecentMessagesInput): Promise<SupportMessage[]> {
    const result = await this.db
      .prepare(
        `SELECT ${MESSAGE_COLUMNS}
        FROM support_messages
        WHERE conversation_id = ?
        ORDER BY created_at DESC, rowid DESC
        LIMIT ?`,
      )
      .bind(input.conversationId, input.limit)
      .all();

    return result.results.map((row) => this.mapMessage(row as MessageRow)).reverse();
  }

  async appendTurn(input: AppendSupportTurnInput): Promise<void> {
    const insertUser = this.db
      .prepare(
        `INSERT INTO support_messages (${MESSAGE_COLUMNS})
        VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        input.user.id,
        input.conversationId,
        "user",
        input.user.content,
        null,
        toEpoch(input.user.createdAt),
      );

    const insertAssistant = this.db
      .prepare(
        `INSERT INTO support_messages (${MESSAGE_COLUMNS})
        VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        input.assistant.id,
        input.conversationId,
        "assistant",
        input.assistant.content,
        JSON.stringify(input.assistant.links),
        toEpoch(input.assistant.createdAt),
      );

    const updateConversation = this.db
      .prepare(
        `UPDATE support_conversations
        SET updated_at = ?, last_message_at = ?, expires_at = ?
        WHERE id = ?`,
      )
      .bind(
        toEpoch(input.lastMessageAt),
        toEpoch(input.lastMessageAt),
        toEpoch(input.expiresAt),
        input.conversationId,
      );

    await this.db.batch([insertUser, insertAssistant, updateConversation]);
  }

  async deleteExpired(now: Date): Promise<number> {
    const result = await this.db
      .prepare("DELETE FROM support_conversations WHERE expires_at <= ?")
      .bind(toEpoch(now))
      .run();

    return result.meta.changes;
  }

  async deleteForAccount(accountId: string): Promise<number> {
    const result = await this.db
      .prepare("DELETE FROM support_conversations WHERE account_id = ?")
      .bind(accountId)
      .run();

    return result.meta.changes;
  }

  private mapConversation(row: ConversationRow): SupportConversation {
    return {
      id: row.id,
      accountId: row.account_id,
      tokenHash: row.token_hash,
      locale: row.locale,
      status: row.status as SupportConversationStatus,
      createdAt: fromEpoch(row.created_at) ?? new Date(0),
      updatedAt: fromEpoch(row.updated_at) ?? new Date(0),
      lastMessageAt: fromEpoch(row.last_message_at) ?? new Date(0),
      expiresAt: fromEpoch(row.expires_at) ?? new Date(0),
    };
  }

  private mapMessage(row: MessageRow): SupportMessage {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      role: row.role as SupportMessageRole,
      content: row.content,
      links: parseLinks(row.links_json),
      createdAt: fromEpoch(row.created_at) ?? new Date(0),
    };
  }
}
