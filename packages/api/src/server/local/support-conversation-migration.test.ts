import { DatabaseSync } from "node:sqlite";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { describe, expect, it } from "vitest";

function names(rows: unknown[]): string[] {
  return rows.map((row) => (row as { name: string }).name);
}

describe("support conversation migration", () => {
  it("creates both tables, their indexes and cascading foreign keys", () => {
    const database = new DatabaseSync(":memory:");
    applyLocalMigrations(database);

    expect(
      names(database.prepare("SELECT name FROM pragma_table_info('support_conversations')").all()),
    ).toEqual([
      "id",
      "account_id",
      "token_hash",
      "locale",
      "status",
      "created_at",
      "updated_at",
      "last_message_at",
      "expires_at",
    ]);
    expect(
      names(database.prepare("SELECT name FROM pragma_table_info('support_messages')").all()),
    ).toEqual(["id", "conversation_id", "role", "content", "links_json", "created_at"]);
    expect(
      names(
        database
          .prepare(
            "SELECT name FROM pragma_index_list('support_conversations') WHERE name NOT LIKE 'sqlite_%'",
          )
          .all(),
      ).sort(),
    ).toEqual([
      "support_conversations_account_last_idx",
      "support_conversations_expires_idx",
      "support_conversations_token_hash_unique",
    ]);
    expect(
      names(
        database
          .prepare(
            "SELECT name FROM pragma_index_list('support_messages') WHERE name NOT LIKE 'sqlite_%'",
          )
          .all(),
      ),
    ).toEqual(["support_messages_conversation_created_idx"]);
    expect(
      (
        database
          .prepare("SELECT on_delete FROM pragma_foreign_key_list('support_conversations')")
          .get() as { on_delete: string }
      ).on_delete,
    ).toBe("CASCADE");
    expect(
      (
        database
          .prepare("SELECT on_delete FROM pragma_foreign_key_list('support_messages')")
          .get() as { on_delete: string }
      ).on_delete,
    ).toBe("CASCADE");
  });

  it("cascades account deletion and expired cleanup to the messages", () => {
    const database = new DatabaseSync(":memory:");

    applyLocalMigrations(database);

    database.exec("PRAGMA foreign_keys=ON");

    database.exec(
      "INSERT INTO accounts (id, email, created_at, updated_at) VALUES ('a1','e@x.com',1,1)",
    );

    database.exec(
      `INSERT INTO support_conversations
        (id, account_id, token_hash, locale, status, created_at, updated_at, last_message_at, expires_at)
        VALUES ('c1','a1','h1','es','active',1,1,1,99),('c2',NULL,'h2','es','active',1,1,1,1)`,
    );

    database.exec(
      `INSERT INTO support_messages (id, conversation_id, role, content, links_json, created_at)
        VALUES ('m1','c1','user','x',NULL,1),('m2','c1','assistant','y','[]',1),('m3','c2','user','x',NULL,1)`,
    );

    database.exec("DELETE FROM accounts WHERE id='a1'");

    expect(
      (database.prepare("SELECT count(*) AS n FROM support_conversations").get() as { n: number })
        .n,
    ).toBe(1);
    expect(
      (database.prepare("SELECT count(*) AS n FROM support_messages").get() as { n: number }).n,
    ).toBe(1);

    database.exec("DELETE FROM support_conversations WHERE expires_at <= 1");

    expect(
      (database.prepare("SELECT count(*) AS n FROM support_messages").get() as { n: number }).n,
    ).toBe(0);
  });
});
