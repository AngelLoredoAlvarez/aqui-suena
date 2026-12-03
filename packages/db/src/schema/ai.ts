import { businesses } from "@aqui-suena/db/schema/directory";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const aiUsage = sqliteTable(
  "ai_usage",
  {
    day: text("day").notNull(),
    scope: text("scope").notNull(),
    kind: text("kind", { enum: ["chat", "ocr", "caption", "vision", "embedding"] }).notNull(),
    count: integer("count").notNull().default(0),
    neuronEstimate: integer("neuron_estimate").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.day, table.scope, table.kind] })],
);

export const assistantStats = sqliteTable(
  "assistant_stats",
  {
    day: text("day").notNull(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["impression", "citation", "click"] }).notNull(),
    channel: text("channel", { enum: ["organic", "highlighted"] }).notNull(),
    count: integer("count").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.businessId, table.kind, table.channel] }),
    index("assistant_stats_business_day_idx").on(table.businessId, table.day),
  ],
);
