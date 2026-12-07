import { hashConversationToken } from "@aqui-suena/api/domain/support/conversation/conversation-token";
import { GetSupportHistory } from "@aqui-suena/api/domain/support/conversation/get-support-history";
import { SupportConversationAccess } from "@aqui-suena/api/domain/support/conversation/support-conversation-access";
import { InMemorySupportConversations } from "@aqui-suena/api/infrastructure/memory/support/in-memory-support-conversations";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-06T12:00:00Z");
const TOKEN = "client-token-value";

async function seeded(count: number, accountId: string | null = "acc-1") {
  const repository = new InMemorySupportConversations();

  await repository.create({
    id: "conv-1",
    accountId,
    tokenHash: await hashConversationToken(TOKEN),
    locale: "es",
    createdAt: NOW,
    expiresAt: new Date(NOW.getTime() + 60_000),
  });

  for (let index = 0; index < count; index += 1) {
    await repository.appendTurn({
      conversationId: "conv-1",
      user: { id: `u${index}`, content: `pregunta ${index}`, createdAt: NOW },
      assistant: {
        id: `a${index}`,
        content: `respuesta ${index}`,
        links: [],
        createdAt: NOW,
      },
      lastMessageAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });
  }

  const history = new GetSupportHistory({
    conversations: repository,
    access: new SupportConversationAccess({ conversations: repository, now: () => NOW }),
  });

  return { repository, history };
}

describe("GetSupportHistory", () => {
  it("restores the owned conversation text in chronological order", async () => {
    const { history } = await seeded(2);

    const result = await history.execute({
      conversation: { conversationId: "conv-1" },
      actor: { accountId: "acc-1" },
    });

    expect(result).toMatchObject({ status: "ok" });
    expect(result.status === "ok" ? result.messages : []).toEqual([
      expect.objectContaining({ id: "u0", role: "user", content: "pregunta 0", links: [] }),
      expect.objectContaining({ id: "a0", role: "assistant" }),
      expect.objectContaining({ id: "u1", role: "user" }),
      expect.objectContaining({ id: "a1", role: "assistant" }),
    ]);
  });

  it("formats stored assistant messages when restoring history", async () => {
    const repository = new InMemorySupportConversations();

    await repository.create({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: await hashConversationToken(TOKEN),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    await repository.appendTurn({
      conversationId: "conv-1",
      user: { id: "u1", content: "**pregunta**", createdAt: NOW },
      assistant: {
        id: "a1",
        content: "**Opciones:**\n- Uno\n- Dos",
        links: [],
        createdAt: NOW,
      },
      lastMessageAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    await repository.appendTurn({
      conversationId: "conv-1",
      user: { id: "u2", content: "otra", createdAt: NOW },
      assistant: {
        id: "a2",
        content: "Listo:\n\n• Uno\n• Dos",
        links: [],
        createdAt: NOW,
      },
      lastMessageAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    const history = new GetSupportHistory({
      conversations: repository,
      access: new SupportConversationAccess({ conversations: repository, now: () => NOW }),
    });

    const result = await history.execute({
      conversation: { conversationId: "conv-1" },
      actor: { accountId: "acc-1" },
    });

    const messages = result.status === "ok" ? result.messages : [];

    expect(messages.find((message) => message.id === "a1")?.content).toBe(
      "Opciones:\n\n• Uno\n• Dos",
    );
    expect(messages.find((message) => message.id === "a2")?.content).toBe("Listo:\n\n• Uno\n• Dos");
    expect(messages.find((message) => message.id === "u1")?.content).toBe("**pregunta**");
  });

  it("answers not found for another account or a wrong token", async () => {
    const { history } = await seeded(1, null);

    await expect(
      history.execute({
        conversation: { conversationId: "conv-1", conversationToken: "wrong" },
        actor: {},
      }),
    ).resolves.toEqual({ status: "not_found" });

    await expect(
      new GetSupportHistory({
        conversations: new InMemorySupportConversations(),
        access: new SupportConversationAccess({
          conversations: new InMemorySupportConversations(),
          now: () => NOW,
        }),
      }).execute({ conversation: { conversationId: "missing" }, actor: { accountId: "acc-1" } }),
    ).resolves.toEqual({ status: "not_found" });

    await expect(
      history.execute({
        conversation: { conversationId: "conv-1" },
        actor: { accountId: "acc-2" },
      }),
    ).resolves.toEqual({ status: "not_found" });
  });

  it("restores an anonymous conversation with its token", async () => {
    const { history } = await seeded(1, null);

    const result = await history.execute({
      conversation: { conversationId: "conv-1", conversationToken: TOKEN },
      actor: {},
    });

    expect(result.status).toBe("ok");
  });

  it("defaults to twenty messages and clamps the requested limit", async () => {
    const { history } = await seeded(30);

    const defaults = await history.execute({
      conversation: { conversationId: "conv-1" },
      actor: { accountId: "acc-1" },
    });

    const capped = await history.execute({
      conversation: { conversationId: "conv-1" },
      actor: { accountId: "acc-1" },
      limit: 500,
    });

    expect(defaults.status === "ok" ? defaults.messages : []).toHaveLength(20);
    expect(capped.status === "ok" ? capped.messages : []).toHaveLength(50);
  });
});
