import { accounts } from "@aqui-suena/db/schema/accounts";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const businesses = sqliteTable(
  "businesses",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id),
    name: text("name").notNull(),
    category: text("category").notNull(),
    subcategory: text("subcategory"),
    categoryOther: text("category_other"),
    subcategoryOther: text("subcategory_other"),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    timezone: text("timezone").notNull(),
    delivery: integer("delivery", { mode: "boolean" }).notNull().default(false),
    hiddenAt: integer("hidden_at", { mode: "timestamp" }),
    retainedUntil: integer("retained_until", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("businesses_account_idx").on(table.accountId),
    index("businesses_created_at_idx").on(table.createdAt),
    index("businesses_retained_until_idx").on(table.retainedUntil),
  ],
);

export const businessDrafts = sqliteTable("business_drafts", {
  accountId: text("account_id")
    .primaryKey()
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  category: text("category"),
  subcategory: text("subcategory"),
  categoryOther: text("category_other"),
  subcategoryOther: text("subcategory_other"),
  name: text("name"),
  phone: text("phone"),
  phoneCountry: text("phone_country").notNull().default("MX"),
  whatsapp: text("whatsapp"),
  whatsappCountry: text("whatsapp_country").notNull().default("MX"),
  address: text("address"),
  hours: text("hours"),
  weeklyHours: text("weekly_hours"),
  specialHours: text("special_hours"),
  delivery: integer("delivery", { mode: "boolean" }).notNull().default(false),
  deliveryPricing: text("delivery_pricing").notNull().default("free"),
  deliveryConditions: text("delivery_conditions"),
  deliveryConditionOther: text("delivery_condition_other"),
  ownsMedia: integer("owns_media", { mode: "boolean" }).notNull().default(false),
  offersEmergency24h: integer("offers_emergency_24h", { mode: "boolean" }).notNull().default(false),
  offers24hService: integer("offers_24h_service", { mode: "boolean" }).notNull().default(false),
  planId: text("plan_id"),
  billingPeriod: text("billing_period").notNull().default("annual"),
  flyerOwnsMedia: integer("flyer_owns_media", { mode: "boolean" }).notNull().default(false),
  catalog: text("catalog"),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const services = sqliteTable(
  "services",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    basePrice: integer("base_price"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("services_business_id_idx").on(table.businessId)],
);

export const workEntries = sqliteTable(
  "work_entries",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("work_entries_business_id_idx").on(table.businessId)],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    price: integer("price").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("products_business_id_idx").on(table.businessId)],
);

export const hours = sqliteTable(
  "hours",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    day: integer("day").notNull(), // 0..6 (Sun..Sat)
    openMinute: integer("open_minute").notNull(), // minutes since midnight
    closeMinute: integer("close_minute").notNull(),
  },
  (table) => [index("hours_business_id_idx").on(table.businessId)],
);
