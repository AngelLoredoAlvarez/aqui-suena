import type { SupportLink } from "@aqui-suena/api/domain/support/answer/support-links";
import { D1SupportConversations } from "@aqui-suena/api/infrastructure/support/d1/d1-support-conversations";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-06T12:00:00Z");
const EXPIRES = new Date("2026-12-07T12:00:00Z");

const CONVERSATION_ROW = {
  id: "conv-1",
  account_id: "acc-1",
  token_hash: "hash",
  locale: "es",
  status: "active",
  created_at: 1796558400,
  updated_at: 1796558400,
  last_message_at: 1796558400,
  expires_at: 1796644800,
};

const MESSAGE_ROW = {
  id: "m1",
  conversation_id: "conv-1",
  role: "assistant",
  content: "Encontré Taquería Casa Rosa.",
  links_json: JSON.stringify([
    {
      kind: "business",
      businessId: "biz-1",
      label: "Taquería Casa Rosa",
      channel: "organic",
    },
  ]),
  created_at: 1796558400,
};

const LINK: SupportLink = {
  kind: "business",
  businessId: "biz-1",
  label: "Taquería Casa Rosa",
  channel: "organic",
};

describe("D1SupportConversations", () => {
  it("inserts and maps a conversation", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1SupportConversations(fake.db);

    const conversation = await repository.create({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: "hash",
      locale: "es",
      createdAt: NOW,
      expiresAt: EXPIRES,
    });

    expect(conversation).toMatchObject({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: "hash",
      locale: "es",
      status: "active",
      createdAt: NOW,
      updatedAt: NOW,
      lastMessageAt: NOW,
      expiresAt: EXPIRES,
    });
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("INSERT INTO support_conversations");
    expect(fake.statements[0]?.params).toEqual([
      "conv-1",
      "acc-1",
      "hash",
      "es",
      "active",
      1796558400,
      1796558400,
      1796558400,
      1796644800,
    ]);
  });

  it("finds a conversation by id and returns null when missing", async () => {
    const fake = new FakeD1Database(() => ({ first: CONVERSATION_ROW }));
    const repository = new D1SupportConversations(fake.db);

    await expect(repository.findById("conv-1")).resolves.toMatchObject({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: "hash",
    });

    const empty = new D1SupportConversations(new FakeD1Database(() => ({ first: null })).db);

    await expect(empty.findById("missing")).resolves.toBeNull();
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("WHERE id = ?");
  });

  it("counts the stored messages of one conversation", async () => {
    const fake = new FakeD1Database(() => ({ first: { count: 4 } }));
    const repository = new D1SupportConversations(fake.db);

    await expect(repository.countMessages("conv-1")).resolves.toBe(4);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "SELECT COUNT(*) AS count FROM support_messages WHERE conversation_id = ?",
    );
    expect(fake.statements[0]?.params).toEqual(["conv-1"]);
  });

  it("lists the newest messages in chronological order and parses links", async () => {
    const fake = new FakeD1Database(() => ({ all: [MESSAGE_ROW] }));
    const repository = new D1SupportConversations(fake.db);

    const messages = await repository.listRecentMessages({ conversationId: "conv-1", limit: 12 });

    expect(messages).toEqual([
      {
        id: "m1",
        conversationId: "conv-1",
        role: "assistant",
        content: "Encontré Taquería Casa Rosa.",
        links: [LINK],
        createdAt: new Date("2026-12-06T12:00:00Z"),
      },
    ]);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "ORDER BY created_at DESC, rowid DESC LIMIT ?",
    );
    expect(fake.statements[0]?.params).toEqual(["conv-1", 12]);
  });

  it("appends both turns and refreshes the conversation in one batch", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1SupportConversations(fake.db);

    await repository.appendTurn({
      conversationId: "conv-1",
      user: { id: "u1", content: "Busco tacos", createdAt: NOW },
      assistant: { id: "a1", content: "Encontré tacos.", links: [LINK], createdAt: NOW },
      lastMessageAt: NOW,
      expiresAt: EXPIRES,
    });

    expect(fake.statements).toHaveLength(3);
    expect(normalizeSql(fake.statements[0]?.sql)).toContain("INSERT INTO support_messages");
    expect(fake.statements[0]?.params).toEqual([
      "u1",
      "conv-1",
      "user",
      "Busco tacos",
      null,
      1796558400,
    ]);
    expect(fake.statements[1]?.params).toEqual([
      "a1",
      "conv-1",
      "assistant",
      "Encontré tacos.",
      JSON.stringify([LINK]),
      1796558400,
    ]);
    expect(normalizeSql(fake.statements[2]?.sql)).toContain("UPDATE support_conversations");
    expect(fake.statements[2]?.params).toEqual([1796558400, 1796558400, 1796644800, "conv-1"]);
  });

  it("deletes expired conversations and account conversations with their messages", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 3 } }));
    const repository = new D1SupportConversations(fake.db);

    await expect(repository.deleteExpired(NOW)).resolves.toBe(3);
    await expect(repository.deleteForAccount("acc-1")).resolves.toBe(3);

    expect(normalizeSql(fake.statements[0]?.sql)).toContain(
      "DELETE FROM support_conversations WHERE expires_at <= ?",
    );
    expect(fake.statements[0]?.params).toEqual([1796558400]);
    expect(normalizeSql(fake.statements[1]?.sql)).toContain(
      "DELETE FROM support_conversations WHERE account_id = ?",
    );
    expect(fake.statements[1]?.params).toEqual(["acc-1"]);
  });

  it("treats malformed stored links as an empty list", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ ...MESSAGE_ROW, links_json: "not-json" }],
    }));

    const repository = new D1SupportConversations(fake.db);

    const [message] = await repository.listRecentMessages({
      conversationId: "conv-1",
      limit: 1,
    });

    expect(message?.links).toEqual([]);
  });
});
