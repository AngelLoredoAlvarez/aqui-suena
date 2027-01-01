import { accounts } from "@aqui-suena/db/schema/accounts";
import { businesses, products, workEntries } from "@aqui-suena/db/schema/directory";
import { sql } from "drizzle-orm";
import {
  blob,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// Media rows (R2-backed) and the directory attachments that point at them.
// Photos and flyers live here because they reference `media`; keeping them in
// `directory` would make directory -> media -> directory an import cycle.
export const media = sqliteTable(
  "media",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => accounts.id),
    businessId: text("business_id").references(() => businesses.id),
    kind: text("kind").notNull(), // "product-photo" | "flyer" | "spot-audio" | "cover"
    r2Key: text("r2_key").notNull().unique(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("media_owner_id_idx").on(table.ownerId),
    index("media_business_id_idx").on(table.businessId),
  ],
);

export const photos = sqliteTable(
  "photos",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    workEntryId: text("work_entry_id").references(() => workEntries.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // "logo" | "cover" | "product" | "work"
    mediaId: text("media_id").references(() => media.id, { onDelete: "cascade" }),
    url: text("url"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("photos_business_id_idx").on(table.businessId),
    uniqueIndex("photos_media_id_unique").on(table.mediaId),
    uniqueIndex("photos_business_cover_unique")
      .on(table.businessId)
      .where(sql`${table.kind} = 'cover'`),
    check("photos_media_or_url", sql`${table.mediaId} IS NOT NULL OR ${table.url} IS NOT NULL`),
  ],
);

export const flyers = sqliteTable(
  "flyers",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .unique()
      .references(() => businesses.id, { onDelete: "cascade" }),
    mediaId: text("media_id").references(() => media.id, { onDelete: "cascade" }),
    url: text("url"),
    replacedAt: integer("replaced_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("flyers_media_id_unique").on(table.mediaId),
    check("flyers_media_or_url", sql`${table.mediaId} IS NOT NULL OR ${table.url} IS NOT NULL`),
  ],
);

export const mediaInsights = sqliteTable(
  "media_insights",
  {
    id: text("id").primaryKey(),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    photoId: text("photo_id").references(() => photos.id, { onDelete: "cascade" }),
    flyerId: text("flyer_id").references(() => flyers.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["flyer", "work", "product"] }).notNull(),
    visibility: text("visibility", { enum: ["public", "private"] })
      .notNull()
      .default("private"),
    ocrText: text("ocr_text"),
    caption: text("caption"),
    document: text("document").notNull().default(""),
    embedding: blob("embedding", { mode: "buffer" }),
    embeddingModel: text("embedding_model"),
    contentHash: text("content_hash").notNull(),
    status: text("status", { enum: ["pending", "ready", "failed"] })
      .notNull()
      .default("pending"),
    error: text("error"),
    attempts: integer("attempts").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("media_insights_media_id_unique").on(table.mediaId),
    index("media_insights_business_kind_status_idx").on(table.businessId, table.kind, table.status),
    index("media_insights_status_idx").on(table.status),
    index("media_insights_retry_idx")
      .on(table.updatedAt, table.id)
      .where(sql`${table.status} = 'failed' AND ${table.attempts} < 4`),
  ],
);
