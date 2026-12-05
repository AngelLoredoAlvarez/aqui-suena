import { businesses } from "@aqui-suena/db/schema/directory";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
