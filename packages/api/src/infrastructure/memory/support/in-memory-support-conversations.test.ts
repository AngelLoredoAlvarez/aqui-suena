import { InMemorySupportConversations } from "@aqui-suena/api/infrastructure/memory/support/in-memory-support-conversations";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-06T12:00:00Z");

function expiredAt(seconds = 24 * 60 * 60): Date {
  return new Date(NOW.getTime() + seconds * 1000);
}

function conversationInput(id = "conv-1", accountId: string | null = "acc-1") {
  return {
    id,
    accountId,
    tokenHash: `hash-${id}`,
    locale: "es",
    createdAt: NOW,
    expiresAt: expiredAt(),
  };
}

describe("InMemorySupportConversations", () => {
  it("creates an active conversation with the provided ownership", async () => {
    const repository = new InMemorySupportConversations();

    const conversation = await repository.create(conversationInput());

    expect(conversation).toMatchObject({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: "hash-conv-1",
      locale: "es",
      status: "active",
      createdAt: NOW,
      updatedAt: NOW,
      lastMessageAt: NOW,
      expiresAt: expiredAt(),
    });
    await expect(repository.findById("conv-1")).resolves.toEqual(conversation);
  });

  it("appends a user and an assistant turn and moves the retention window", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create(conversationInput());

    const nextExpiry = expiredAt(48 * 60 * 60);

    await repository.appendTurn({
      conversationId: "conv-1",
      user: { id: "m1", content: "Busco tacos", createdAt: NOW },
      assistant: {
        id: "m2",
        content: "Encontré Tacos El Profe.",
        links: [],
        createdAt: new Date(NOW.getTime() + 1000),
      },
      lastMessageAt: new Date(NOW.getTime() + 1000),
      expiresAt: nextExpiry,
    });

    await expect(repository.countMessages("conv-1")).resolves.toBe(2);
    await expect(
      repository.listRecentMessages({ conversationId: "conv-1", limit: 12 }),
    ).resolves.toEqual([
      expect.objectContaining({ id: "m1", role: "user", content: "Busco tacos", links: [] }),
      expect.objectContaining({ id: "m2", role: "assistant", links: [] }),
    ]);
    await expect(repository.findById("conv-1")).resolves.toMatchObject({
      lastMessageAt: new Date(NOW.getTime() + 1000),
      expiresAt: nextExpiry,
    });
  });

  it("returns only the newest messages in chronological order", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create(conversationInput());

    for (let index = 0; index < 5; index += 1) {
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
        expiresAt: expiredAt(),
      });
    }

    const messages = await repository.listRecentMessages({
      conversationId: "conv-1",
      limit: 3,
    });

    expect(messages.map((message) => message.id)).toEqual(["a3", "u4", "a4"]);
  });

  it("ignores messages of another conversation", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create(conversationInput());
    await repository.create(conversationInput("conv-2", null));

    await repository.appendTurn({
      conversationId: "conv-2",
      user: { id: "u1", content: "otra conversación", createdAt: NOW },
      assistant: { id: "a1", content: "respuesta", links: [], createdAt: NOW },
      lastMessageAt: NOW,
      expiresAt: expiredAt(),
    });

    await expect(
      repository.listRecentMessages({ conversationId: "conv-1", limit: 10 }),
    ).resolves.toEqual([]);
    await expect(repository.countMessages("conv-1")).resolves.toBe(0);
  });

  it("deletes expired conversations with their messages", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create({ ...conversationInput("conv-expired"), expiresAt: NOW });
    await repository.create({
      ...conversationInput("conv-active"),
      expiresAt: expiredAt(48 * 60 * 60),
    });
    await repository.appendTurn({
      conversationId: "conv-expired",
      user: { id: "u1", content: "hola", createdAt: NOW },
      assistant: { id: "a1", content: "hola", links: [], createdAt: NOW },
      lastMessageAt: NOW,
      expiresAt: NOW,
    });

    await expect(repository.deleteExpired(NOW)).resolves.toBe(1);
    await expect(repository.findById("conv-expired")).resolves.toBeNull();
    await expect(repository.countMessages("conv-expired")).resolves.toBe(0);
    await expect(repository.findById("conv-active")).resolves.not.toBeNull();
  });

  it("deletes every conversation owned by an account", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create(conversationInput("conv-1", "acc-1"));
    await repository.create(conversationInput("conv-2", "acc-1"));
    await repository.create(conversationInput("conv-3", "acc-2"));

    await expect(repository.deleteForAccount("acc-1")).resolves.toBe(2);
    await expect(repository.findById("conv-1")).resolves.toBeNull();
    await expect(repository.findById("conv-3")).resolves.not.toBeNull();
  });
});
