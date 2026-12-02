import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
