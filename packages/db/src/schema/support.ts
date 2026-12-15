import { accounts } from "@aqui-suena/db/schema/accounts";
import { businesses } from "@aqui-suena/db/schema/directory";
import { blob, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const supportConversations = sqliteTable(
  "support_conversations",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").references(() => accounts.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").unique(),
    locale: text("locale").notNull().default("es"),
    status: text("status", { enum: ["active", "expired"] })
      .notNull()
      .default("active"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    lastMessageAt: integer("last_message_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("support_conversations_account_last_idx").on(table.accountId, table.lastMessageAt),
    index("support_conversations_expires_idx").on(table.expiresAt),
  ],
);

export const supportMessages = sqliteTable(
  "support_messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => supportConversations.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    linksJson: text("links_json"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("support_messages_conversation_created_idx").on(table.conversationId, table.createdAt),
  ],
);

export const contentReports = sqliteTable(
  "content_reports",
  {
    id: text("id").primaryKey(),
    targetType: text("target_type", { enum: ["business", "media", "spot"] }).notNull(),
    targetId: text("target_id").notNull(),
    businessId: text("business_id").references(() => businesses.id, { onDelete: "set null" }),
    reason: text("reason", {
      enum: ["illegal", "unauthorized", "sexual_violence", "impersonation", "other"],
    }).notNull(),
    details: text("details"),
    status: text("status", { enum: ["pending", "actioned", "dismissed"] })
      .notNull()
      .default("pending"),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
  },
  (table) => [
    index("content_reports_status_created_idx").on(table.status, table.createdAt),
    index("content_reports_business_created_idx").on(table.businessId, table.createdAt),
  ],
);

export const supportVocabularyTerms = sqliteTable(
  "support_vocabulary_terms",
  {
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    phonetic: text("phonetic").notNull(),
    phoneticPrefix: text("phonetic_prefix").notNull(),
    phoneticTail: text("phonetic_tail").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.businessId, table.term] }),
    index("support_vocabulary_terms_term_idx").on(table.term),
    index("support_vocabulary_terms_phonetic_idx").on(table.phonetic),
    index("support_vocabulary_terms_phonetic_prefix_idx").on(table.phoneticPrefix),
    index("support_vocabulary_terms_phonetic_tail_idx").on(table.phoneticTail),
  ],
);

export const supportProductGroups = sqliteTable("support_product_groups", {
  name: text("name").primaryKey(),
  labelEs: text("label_es").notNull(),
  labelEn: text("label_en").notNull(),
});

export const supportProductGroupTerms = sqliteTable(
  "support_product_group_terms",
  {
    groupName: text("group_name")
      .notNull()
      .references(() => supportProductGroups.name, { onDelete: "cascade" }),
    term: text("term").notNull(),
    kind: text("kind", { enum: ["keyword", "alternative"] }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.groupName, table.kind, table.term] }),
    index("support_product_group_terms_group_idx").on(table.groupName),
  ],
);

export const supportCatalogEmbeddings = sqliteTable(
  "support_catalog_embeddings",
  {
    kind: text("kind", { enum: ["product", "business"] }).notNull(),
    targetId: text("target_id").notNull(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    document: text("document").notNull(),
    embedding: blob("embedding").notNull(),
    embeddingModel: text("embedding_model").notNull(),
    contentHash: text("content_hash").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.kind, table.targetId] }),
    index("support_catalog_embeddings_business_idx").on(table.businessId),
    index("support_catalog_embeddings_lookup_idx").on(table.embeddingModel, table.kind),
  ],
);
