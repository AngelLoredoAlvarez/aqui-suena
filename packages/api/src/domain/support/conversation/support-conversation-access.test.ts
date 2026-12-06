import { hashConversationToken } from "@aqui-suena/api/domain/support/conversation/conversation-token";
import { SupportConversationAccess } from "@aqui-suena/api/domain/support/conversation/support-conversation-access";
import { InMemorySupportConversations } from "@aqui-suena/api/infrastructure/memory/support/in-memory-support-conversations";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-06T12:00:00Z");

async function repositoryWith(
  options: {
    id?: string;
    accountId?: string | null;
    token?: string;
    expiresAt?: Date;
    status?: "active" | "expired";
  } = {},
) {
  const repository = new InMemorySupportConversations();
  const token = options.token ?? "client-token-value";

  const conversation = await repository.create({
    id: options.id ?? "conv-1",
    accountId: options.accountId === undefined ? "acc-1" : options.accountId,
    tokenHash: await hashConversationToken(token),
    locale: "es",
    createdAt: NOW,
    expiresAt: options.expiresAt ?? new Date(NOW.getTime() + 60_000),
    ...(options.status === undefined ? {} : { status: options.status }),
  });

  return { repository, conversation, token };
}

function access(repository: InMemorySupportConversations) {
  return new SupportConversationAccess({ conversations: repository, now: () => NOW });
}

describe("SupportConversationAccess", () => {
  it("loads an authenticated conversation for its account", async () => {
    const { repository, conversation } = await repositoryWith();

    await expect(
      access(repository).load({ conversationId: conversation.id }, { accountId: "acc-1" }),
    ).resolves.toEqual(conversation);
  });

  it("rejects another account and anonymous access to an owned conversation", async () => {
    const { repository, conversation } = await repositoryWith();

    await expect(
      access(repository).load({ conversationId: conversation.id }, { accountId: "acc-2" }),
    ).resolves.toBeNull();
    await expect(
      access(repository).load({ conversationId: conversation.id }, {}),
    ).resolves.toBeNull();
  });

  it("loads an anonymous conversation only with the matching token", async () => {
    const { repository, conversation, token } = await repositoryWith({
      accountId: null,
    });

    await expect(
      access(repository).load({ conversationId: conversation.id, token }, {}),
    ).resolves.toEqual(conversation);
    await expect(
      access(repository).load({ conversationId: conversation.id, token: "wrong-token" }, {}),
    ).resolves.toBeNull();
    await expect(
      access(repository).load({ conversationId: conversation.id }, {}),
    ).resolves.toBeNull();
  });

  it("treats a conversation past its expiry as not found", async () => {
    const { repository, conversation } = await repositoryWith({
      expiresAt: NOW,
    });

    await expect(
      access(repository).load({ conversationId: conversation.id }, { accountId: "acc-1" }),
    ).resolves.toBeNull();
  });

  it("treats a conversation marked expired as not found", async () => {
    const { repository, conversation } = await repositoryWith({ status: "expired" });

    await expect(
      access(repository).load({ conversationId: conversation.id }, { accountId: "acc-1" }),
    ).resolves.toBeNull();
  });
});
