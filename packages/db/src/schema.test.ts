import {
  accountPreferences,
  accounts,
  aiUsage,
  assistantStats,
  businessDrafts,
  businesses,
  cfdiInvoices,
  contentReports,
  flyers,
  hours,
  listenSessions,
  media,
  mediaInsights,
  paymentEvents,
  payments,
  photos,
  plans,
  products,
  services,
  stations,
  subscriptionReminders,
  subscriptions,
  supportCatalogEmbeddings,
  supportConversations,
  supportFeedbackEvents,
  supportLearnedVariants,
  supportMessages,
  supportSuggestionOffers,
  workEntries,
} from "@aqui-suena/db/schema";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";

function columnNames(table: Parameters<typeof getTableConfig>[0]): string[] {
  return getTableConfig(table).columns.map((column) => column.name);
}

function indexColumns(table: Parameters<typeof getTableConfig>[0], indexName: string): string[] {
  const config = getTableConfig(table).indexes.find(
    (entry) => entry.config.name === indexName,
  )?.config;

  return (config?.columns ?? []).map((column) => ("name" in column ? column.name : "sql"));
}

function columnByName(table: Parameters<typeof getTableConfig>[0], name: string) {
  return getTableConfig(table).columns.find((column) => column.name === name);
}

describe("subscription_reminders", () => {
  it("scopes every reminder to a billing period", () => {
    expect(columnNames(subscriptionReminders)).toEqual(
      expect.arrayContaining(["subscription_id", "type", "period_ends_at", "sent_at"]),
    );
    expect(
      indexColumns(subscriptionReminders, "subscription_reminders_subscription_type_period_unique"),
    ).toEqual(["subscription_id", "type", "period_ends_at"]);
  });
});

describe("support conversations", () => {
  it("stores ownership, hashed credentials and the retention boundary", () => {
    expect(columnNames(supportConversations)).toEqual(
      expect.arrayContaining([
        "id",
        "account_id",
        "token_hash",
        "locale",
        "status",
        "created_at",
        "updated_at",
        "last_message_at",
        "expires_at",
      ]),
    );
    expect(indexColumns(supportConversations, "support_conversations_account_last_idx")).toEqual([
      "account_id",
      "last_message_at",
    ]);
    expect(indexColumns(supportConversations, "support_conversations_expires_idx")).toEqual([
      "expires_at",
    ]);
    expect(columnByName(supportConversations, "expires_at")?.notNull).toBe(true);
    expect(columnByName(supportMessages, "conversation_id")?.notNull).toBe(true);
  });

  it("indexes message replay by conversation and time", () => {
    expect(columnNames(supportMessages)).toEqual(
      expect.arrayContaining([
        "id",
        "conversation_id",
        "role",
        "content",
        "links_json",
        "created_at",
      ]),
    );
    expect(indexColumns(supportMessages, "support_messages_conversation_created_idx")).toEqual([
      "conversation_id",
      "created_at",
    ]);
  });
});

describe("support feedback and learned variants", () => {
  it("stores bounded feedback events with pair and expiry indexes", () => {
    expect(columnNames(supportFeedbackEvents)).toEqual([
      "id",
      "kind",
      "variant",
      "canonical",
      "created_at",
      "expires_at",
    ]);
    expect(indexColumns(supportFeedbackEvents, "support_feedback_events_pair_idx")).toEqual([
      "variant",
      "canonical",
      "kind",
    ]);
    expect(indexColumns(supportFeedbackEvents, "support_feedback_events_expires_idx")).toEqual([
      "expires_at",
    ]);
    expect(columnByName(supportFeedbackEvents, "expires_at")?.notNull).toBe(true);
  });

  it("scopes pending suggestion offers to conversations and expiry", () => {
    expect(columnNames(supportSuggestionOffers)).toEqual([
      "id",
      "conversation_id",
      "variant",
      "canonical",
      "query",
      "created_at",
      "expires_at",
    ]);
    expect(
      indexColumns(supportSuggestionOffers, "support_suggestion_offers_conversation_idx"),
    ).toEqual(["conversation_id"]);
    expect(indexColumns(supportSuggestionOffers, "support_suggestion_offers_expires_idx")).toEqual([
      "expires_at",
    ]);

    const conversationReference = getTableConfig(supportSuggestionOffers).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === supportConversations,
    );

    expect(conversationReference?.onDelete).toBe("cascade");
  });

  it("keys learned variants by variant and keeps confidence and stale indexes", () => {
    expect(columnNames(supportLearnedVariants)).toEqual([
      "variant",
      "canonical",
      "frequency",
      "accepted_count",
      "confidence",
      "updated_at",
      "expires_at",
    ]);

    expect(columnByName(supportLearnedVariants, "variant")?.primary).toBe(true);
    expect(columnByName(supportLearnedVariants, "confidence")?.notNull).toBe(true);
    expect(columnByName(supportLearnedVariants, "expires_at")?.notNull).toBe(true);
    expect(indexColumns(supportLearnedVariants, "support_learned_variants_canonical_idx")).toEqual([
      "canonical",
    ]);
    expect(indexColumns(supportLearnedVariants, "support_learned_variants_updated_idx")).toEqual([
      "updated_at",
    ]);
    expect(indexColumns(supportLearnedVariants, "support_learned_variants_expires_idx")).toEqual([
      "expires_at",
    ]);
  });
});

describe("support catalog embeddings", () => {
  it("stores one embedding per catalog entry and cascades with the business", () => {
    expect(columnNames(supportCatalogEmbeddings)).toEqual([
      "kind",
      "target_id",
      "business_id",
      "document",
      "embedding",
      "embedding_model",
      "content_hash",
      "updated_at",
    ]);

    const [primaryKey] = getTableConfig(supportCatalogEmbeddings).primaryKeys;

    expect(primaryKey?.columns.map((column) => column.name)).toEqual(["kind", "target_id"]);

    const businessReference = getTableConfig(supportCatalogEmbeddings).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === businesses,
    );

    expect(businessReference?.onDelete).toBe("cascade");
    expect(columnByName(supportCatalogEmbeddings, "embedding")?.notNull).toBe(true);
  });

  it("indexes lookup by business and by model plus kind", () => {
    expect(
      indexColumns(supportCatalogEmbeddings, "support_catalog_embeddings_business_idx"),
    ).toEqual(["business_id"]);
    expect(indexColumns(supportCatalogEmbeddings, "support_catalog_embeddings_lookup_idx")).toEqual(
      ["embedding_model", "kind"],
    );
  });
});

describe("cron query indexes", () => {
  it("indexes the filters every scheduled sweep reads", () => {
    expect(indexColumns(cfdiInvoices, "cfdi_invoices_status_updated_idx")).toEqual([
      "status",
      "updated_at",
    ]);
    expect(indexColumns(payments, "payments_status_created_idx")).toEqual(["status", "created_at"]);
    expect(indexColumns(payments, "payments_subscription_created_idx")).toEqual([
      "subscription_id",
      "created_at",
    ]);
    expect(indexColumns(subscriptions, "subscriptions_status_ends_idx")).toEqual([
      "status",
      "ends_at",
    ]);
    expect(indexColumns(subscriptions, "subscriptions_status_grace_idx")).toEqual([
      "status",
      "grace_end",
    ]);
    expect(indexColumns(subscriptions, "subscriptions_account_status_idx")).toEqual([
      "account_id",
      "status",
    ]);
    expect(indexColumns(businesses, "businesses_account_idx")).toEqual(["account_id"]);
  });
});

describe("directory foreign keys", () => {
  it("cascades business children when a business is deleted", () => {
    for (const table of [services, workEntries, products, photos, flyers, hours]) {
      const foreignKeys = getTableConfig(table).foreignKeys.filter(
        (foreignKey) => foreignKey.reference().foreignTable === businesses,
      );

      expect(foreignKeys.length).toBeGreaterThan(0);
      for (const foreignKey of foreignKeys) {
        expect(foreignKey.onDelete).toBe("cascade");
      }
    }
  });

  it("cascades a photo when its work entry or product is deleted", () => {
    const foreignKeys = getTableConfig(photos).foreignKeys;
    const workEntry = foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === workEntries,
    );
    const product = foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === products,
    );

    expect(workEntry?.onDelete).toBe("cascade");
    expect(product?.onDelete).toBe("cascade");
  });
});

describe("stations", () => {
  it("exposes id, name and stream url columns", () => {
    expect(columnNames(stations)).toEqual(expect.arrayContaining(["id", "name", "stream_url"]));
  });
});

describe("listenSessions", () => {
  it("exposes id, station reference, timestamps and listener count", () => {
    expect(columnNames(listenSessions)).toEqual(
      expect.arrayContaining(["id", "station_id", "started_at", "ended_at", "listeners"]),
    );
  });
});

describe("businesses", () => {
  it("exposes id, account reference, name, category, phone, email, address, timezone, delivery, visibility/retention and timestamps", () => {
    expect(columnNames(businesses)).toEqual(
      expect.arrayContaining([
        "id",
        "account_id",
        "name",
        "category",
        "phone",
        "email",
        "address",
        "timezone",
        "delivery",
        "hidden_at",
        "retained_until",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("products", () => {
  it("exposes id, business reference, name, description and price", () => {
    expect(columnNames(products)).toEqual(
      expect.arrayContaining(["id", "business_id", "name", "description", "price"]),
    );
  });
});

describe("photos", () => {
  it("exposes id, business reference, optional work entry reference, optional product reference, kind and url", () => {
    expect(columnNames(photos)).toEqual(
      expect.arrayContaining([
        "id",
        "business_id",
        "work_entry_id",
        "product_id",
        "kind",
        "media_id",
        "url",
      ]),
    );
  });

  it("allows at most one cover photo per business through a partial unique index", () => {
    const config = getTableConfig(photos);

    const coverIndex = config.indexes.find(
      (entry) => entry.config.name === "photos_business_cover_unique",
    )?.config;

    expect(coverIndex?.unique).toBe(true);
    expect(coverIndex?.columns.map((column) => ("name" in column ? column.name : "sql"))).toEqual([
      "business_id",
    ]);
    expect(coverIndex?.where).toBeDefined();
  });

  it("links a photo to media and keeps the legacy url optional", () => {
    const config = getTableConfig(photos);
    const mediaId = config.columns.find((column) => column.name === "media_id");
    const url = config.columns.find((column) => column.name === "url");
    const mediaReference = config.foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === media,
    );

    expect(mediaId?.notNull).toBe(false);
    expect(url?.notNull).toBe(false);
    expect(mediaReference?.onDelete).toBe("cascade");
  });
});

describe("hours", () => {
  it("exposes id, business reference, day and open/close minutes", () => {
    expect(columnNames(hours)).toEqual(
      expect.arrayContaining(["id", "business_id", "day", "open_minute", "close_minute"]),
    );
  });
});

describe("accounts", () => {
  it("exposes identity, plan, billing and timestamp columns", () => {
    expect(columnNames(accounts)).toEqual(
      expect.arrayContaining([
        "id",
        "email",
        "plan_id",
        "conekta_customer_id",
        "default_card_source_id",
        "card_brand",
        "card_last4",
        "card_exp_month",
        "card_exp_year",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("account_preferences", () => {
  it("exposes the account reference, locale, renewal reminders and update time", () => {
    expect(columnNames(accountPreferences)).toEqual(
      expect.arrayContaining(["account_id", "locale", "renewal_reminders_enabled", "updated_at"]),
    );
  });
});

describe("cfdi_invoices", () => {
  it("exposes the cancellation audit fields and the substitution UUID", () => {
    expect(columnNames(cfdiInvoices)).toEqual(
      expect.arrayContaining(["status", "cancellation_motive", "acuse_key", "substitution_uuid"]),
    );
  });
});

describe("plans", () => {
  it("exposes id, name, audience, description, benefits, prices, currency, active flag and timestamps", () => {
    expect(columnNames(plans)).toEqual(
      expect.arrayContaining([
        "id",
        "name",
        "audience",
        "description",
        "benefits",
        "price_monthly",
        "price_annual",
        "currency",
        "active",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("subscriptions", () => {
  it("exposes id, account reference, plan reference, billing interval, status, period timestamps and grace end", () => {
    expect(columnNames(subscriptions)).toEqual(
      expect.arrayContaining([
        "id",
        "account_id",
        "plan_id",
        "billing_interval",
        "status",
        "started_at",
        "ends_at",
        "grace_end",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("payments", () => {
  it("exposes the checkout intent, provider, period and idempotency columns", () => {
    expect(columnNames(payments)).toEqual(
      expect.arrayContaining([
        "id",
        "account_id",
        "subscription_id",
        "plan_id",
        "billing_interval",
        "method",
        "provider",
        "provider_order_id",
        "provider_charge_id",
        "idempotency_key",
        "amount",
        "currency",
        "status",
        "reference",
        "next_action_url",
        "expires_at",
        "failure_reason",
        "period_start",
        "period_end",
        "paid_at",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("paymentEvents", () => {
  it("exposes provider event identity, type, payment reference and processing state", () => {
    expect(columnNames(paymentEvents)).toEqual(
      expect.arrayContaining([
        "id",
        "provider_event_id",
        "type",
        "payment_id",
        "payload_hash",
        "livemode",
        "processed_at",
        "created_at",
      ]),
    );
  });
});

describe("services", () => {
  it("exposes id, business reference, name, description, base price and timestamps", () => {
    expect(columnNames(services)).toEqual(
      expect.arrayContaining([
        "id",
        "business_id",
        "name",
        "description",
        "base_price",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("workEntries", () => {
  it("exposes id, business reference, title, description and timestamps", () => {
    expect(columnNames(workEntries)).toEqual(
      expect.arrayContaining([
        "id",
        "business_id",
        "title",
        "description",
        "created_at",
        "updated_at",
      ]),
    );
  });
});

describe("flyers", () => {
  it("exposes id, business reference, media link, optional url, replaced at and timestamps", () => {
    expect(columnNames(flyers)).toEqual(
      expect.arrayContaining([
        "id",
        "business_id",
        "media_id",
        "url",
        "replaced_at",
        "created_at",
        "updated_at",
      ]),
    );
  });

  it("links a flyer to media and keeps the legacy url optional", () => {
    const config = getTableConfig(flyers);
    const mediaId = config.columns.find((column) => column.name === "media_id");
    const url = config.columns.find((column) => column.name === "url");
    const mediaReference = config.foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === media,
    );

    expect(mediaId?.notNull).toBe(false);
    expect(url?.notNull).toBe(false);
    expect(mediaReference?.onDelete).toBe("cascade");
  });
});

describe("media", () => {
  it("exposes owner, optional business scope, kind, key, metadata and creation time", () => {
    expect(columnNames(media)).toEqual(
      expect.arrayContaining([
        "id",
        "owner_id",
        "business_id",
        "kind",
        "r2_key",
        "mime",
        "size",
        "created_at",
      ]),
    );
  });

  it("scopes a media row to a business without cascading the delete", () => {
    const config = getTableConfig(media);
    const businessId = config.columns.find((column) => column.name === "business_id");
    const businessReference = config.foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === businesses,
    );

    expect(businessId?.notNull).toBe(false);
    expect(businessReference).toBeDefined();
    expect(businessReference?.onDelete).toBeUndefined();
  });

  it("stores one absolute object key per media row", () => {
    const r2Key = columnByName(media, "r2_key");

    expect(r2Key?.notNull).toBe(true);
    expect(r2Key?.isUnique).toBe(true);
  });
});

describe("mediaInsights", () => {
  it("stores the media scope, ingestion state and embedding columns", () => {
    expect(columnNames(mediaInsights)).toEqual(
      expect.arrayContaining([
        "id",
        "media_id",
        "business_id",
        "photo_id",
        "flyer_id",
        "kind",
        "visibility",
        "ocr_text",
        "caption",
        "document",
        "embedding",
        "embedding_model",
        "content_hash",
        "status",
        "error",
        "attempts",
        "created_at",
        "updated_at",
      ]),
    );
  });

  it("defaults new insights to private and pending with zero attempts", () => {
    expect(columnByName(mediaInsights, "visibility")?.default).toBe("private");
    expect(columnByName(mediaInsights, "status")?.default).toBe("pending");
    expect(columnByName(mediaInsights, "attempts")?.default).toBe(0);
  });

  it("cascades the insight from every parent it references", () => {
    for (const column of ["media_id", "business_id", "photo_id", "flyer_id"]) {
      const foreignKey = getTableConfig(mediaInsights).foreignKeys.find(
        (entry) => entry.reference().columns[0]?.name === column,
      );

      expect(foreignKey?.onDelete).toBe("cascade");
    }
  });

  it("enforces one insight per media and the retrieval indexes", () => {
    expect(indexColumns(mediaInsights, "media_insights_media_id_unique")).toEqual(["media_id"]);
    expect(indexColumns(mediaInsights, "media_insights_business_kind_status_idx")).toEqual([
      "business_id",
      "kind",
      "status",
    ]);
    expect(indexColumns(mediaInsights, "media_insights_status_idx")).toEqual(["status"]);
  });

  it("adds a partial retry index for the failed sweep", () => {
    const retryIndex = getTableConfig(mediaInsights).indexes.find(
      (entry) => entry.config.name === "media_insights_retry_idx",
    )?.config;

    expect(
      (retryIndex?.columns ?? []).map((column) => ("name" in column ? column.name : "sql")),
    ).toEqual(["updated_at", "id"]);
    expect(retryIndex?.where).toBeDefined();
  });
});

describe("aiUsage", () => {
  it("keys the daily counter by day, scope and kind", () => {
    const [primaryKey] = getTableConfig(aiUsage).primaryKeys;

    expect(primaryKey?.columns.map((column) => column.name)).toEqual(["day", "scope", "kind"]);
  });

  it("starts both counters at zero", () => {
    expect(columnByName(aiUsage, "count")?.default).toBe(0);
    expect(columnByName(aiUsage, "neuron_estimate")?.default).toBe(0);
  });
});

describe("assistantStats", () => {
  it("keys the daily counter by day, business, kind and channel", () => {
    const [primaryKey] = getTableConfig(assistantStats).primaryKeys;

    expect(primaryKey?.columns.map((column) => column.name)).toEqual([
      "day",
      "business_id",
      "kind",
      "channel",
    ]);
    expect(columnByName(assistantStats, "count")?.default).toBe(0);
  });

  it("indexes the owner report by business and day", () => {
    expect(indexColumns(assistantStats, "assistant_stats_business_day_idx")).toEqual([
      "business_id",
      "day",
    ]);
  });
});

describe("contentReports", () => {
  it("stores the target, reason, IP hash and review state", () => {
    expect(columnNames(contentReports)).toEqual([
      "id",
      "target_type",
      "target_id",
      "business_id",
      "reason",
      "details",
      "status",
      "ip_hash",
      "created_at",
      "reviewed_at",
    ]);
    expect(columnByName(contentReports, "status")?.default).toBe("pending");
    expect(columnByName(contentReports, "details")?.notNull).toBe(false);
    expect(columnByName(contentReports, "ip_hash")?.notNull).toBe(false);
    expect(columnByName(contentReports, "reviewed_at")?.notNull).toBe(false);
  });

  it("indexes pending reports and reports per business", () => {
    expect(indexColumns(contentReports, "content_reports_status_created_idx")).toEqual([
      "status",
      "created_at",
    ]);
    expect(indexColumns(contentReports, "content_reports_business_created_idx")).toEqual([
      "business_id",
      "created_at",
    ]);
  });
});

describe("accounts identity and plan default", () => {
  it("enforces a unique email", () => {
    expect(columnByName(accounts, "email")?.notNull).toBe(true);
    expect(columnByName(accounts, "email")?.isUnique).toBe(true);
  });

  it("defaults new accounts to the community plan", () => {
    expect(columnByName(accounts, "plan_id")?.default).toBe("community");
  });
});

describe("account_preferences cascade and defaults", () => {
  it("cascades preferences when the account is deleted", () => {
    const foreignKey = getTableConfig(accountPreferences).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === accounts,
    );

    expect(foreignKey?.onDelete).toBe("cascade");
  });

  it("defaults to es-MX with renewal reminders on", () => {
    expect(columnByName(accountPreferences, "locale")?.default).toBe("es-MX");
    expect(columnByName(accountPreferences, "renewal_reminders_enabled")?.default).toBe(true);
  });
});

describe("subscriptions defaults", () => {
  it("defaults new subscriptions to a monthly active state", () => {
    expect(columnByName(subscriptions, "billing_interval")?.default).toBe("monthly");
    expect(columnByName(subscriptions, "status")?.default).toBe("active");
  });
});

describe("payments defaults and idempotency", () => {
  it("defaults new payments to pending MXN via conekta on a monthly interval", () => {
    expect(columnByName(payments, "status")?.default).toBe("pending");
    expect(columnByName(payments, "currency")?.default).toBe("MXN");
    expect(columnByName(payments, "provider")?.default).toBe("conekta");
    expect(columnByName(payments, "billing_interval")?.default).toBe("monthly");
  });

  it("enforces a unique idempotency key per payment", () => {
    expect(columnByName(payments, "idempotency_key")?.notNull).toBe(true);
    expect(columnByName(payments, "idempotency_key")?.isUnique).toBe(true);
  });
});

describe("paymentEvents identity", () => {
  it("deduplicates provider events by id", () => {
    expect(columnByName(paymentEvents, "provider_event_id")?.notNull).toBe(true);
    expect(columnByName(paymentEvents, "provider_event_id")?.isUnique).toBe(true);
  });
});

describe("plans defaults", () => {
  it("defaults new plans to MXN and active", () => {
    expect(columnByName(plans, "currency")?.default).toBe("MXN");
    expect(columnByName(plans, "active")?.default).toBe(true);
  });
});

describe("listenSessions defaults and station reference", () => {
  it("starts the listener count at zero and references the station", () => {
    expect(columnByName(listenSessions, "listeners")?.default).toBe(0);

    const foreignKey = getTableConfig(listenSessions).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === stations,
    );

    expect(foreignKey).toBeDefined();
  });
});

describe("support conversation credentials and defaults", () => {
  it("enforces a unique token hash and cascades on account delete", () => {
    expect(columnByName(supportConversations, "token_hash")?.isUnique).toBe(true);

    const accountReference = getTableConfig(supportConversations).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === accounts,
    );

    expect(accountReference?.onDelete).toBe("cascade");
  });

  it("defaults new conversations to Spanish and active", () => {
    expect(columnByName(supportConversations, "locale")?.default).toBe("es");
    expect(columnByName(supportConversations, "status")?.default).toBe("active");
  });

  it("cascades messages when the conversation is deleted", () => {
    const foreignKey = getTableConfig(supportMessages).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === supportConversations,
    );

    expect(foreignKey?.onDelete).toBe("cascade");
  });
});

describe("business_drafts plan selection", () => {
  it("stores an optional plan and defaults the billing period to annual", () => {
    expect(columnNames(businessDrafts)).toEqual(
      expect.arrayContaining(["plan_id", "billing_period"]),
    );
    expect(columnByName(businessDrafts, "plan_id")?.notNull).toBe(false);
    expect(columnByName(businessDrafts, "billing_period")?.notNull).toBe(true);
    expect(columnByName(businessDrafts, "billing_period")?.default).toBe("annual");
  });

  it("stores the flyer ownership declaration defaulting to false", () => {
    expect(columnNames(businessDrafts)).toEqual(expect.arrayContaining(["flyer_owns_media"]));
    expect(columnByName(businessDrafts, "flyer_owns_media")?.notNull).toBe(true);
    expect(columnByName(businessDrafts, "flyer_owns_media")?.default).toBe(false);
  });

  it("stores the catalog JSON as an optional column", () => {
    expect(columnNames(businessDrafts)).toEqual(expect.arrayContaining(["catalog"]));
    expect(columnByName(businessDrafts, "catalog")?.notNull).toBe(false);
  });

  it("stores the 24-hour service flags defaulting to false", () => {
    expect(columnNames(businessDrafts)).toEqual(
      expect.arrayContaining(["offers_emergency_24h", "offers_24h_service"]),
    );

    for (const column of ["offers_emergency_24h", "offers_24h_service"]) {
      expect(columnByName(businessDrafts, column)?.notNull).toBe(true);
      expect(columnByName(businessDrafts, column)?.default).toBe(false);
    }
  });
});

describe("contentReports business reference", () => {
  it("keeps the report when the business is deleted (set null)", () => {
    const foreignKey = getTableConfig(contentReports).foreignKeys.find(
      (foreignKey) => foreignKey.reference().foreignTable === businesses,
    );

    expect(foreignKey?.onDelete).toBe("set null");
  });
});

describe("hot query indexes", () => {
  const expected: [Parameters<typeof indexColumns>[0], string, string[]][] = [
    [businesses, "businesses_created_at_idx", ["created_at"]],
    [businesses, "businesses_retained_until_idx", ["retained_until"]],
    [services, "services_business_id_idx", ["business_id"]],
    [workEntries, "work_entries_business_id_idx", ["business_id"]],
    [products, "products_business_id_idx", ["business_id"]],
    [hours, "hours_business_id_idx", ["business_id"]],
    [media, "media_owner_id_idx", ["owner_id"]],
    [media, "media_business_id_idx", ["business_id"]],
    [photos, "photos_business_id_idx", ["business_id"]],
    [cfdiInvoices, "cfdi_invoices_account_id_idx", ["account_id"]],
  ];

  for (const [table, name, columns] of expected) {
    it(`indexes ${name}`, () => {
      expect(indexColumns(table, name)).toEqual(columns);
    });
  }
});
