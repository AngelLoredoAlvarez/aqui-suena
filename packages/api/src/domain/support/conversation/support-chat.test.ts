import type {
  AnswerSupportQuestionInput,
  SupportAnswer,
} from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import { hashConversationToken } from "@aqui-suena/api/domain/support/conversation/conversation-token";
import { SupportChat } from "@aqui-suena/api/domain/support/conversation/support-chat";
import type { SupportConversationRepository } from "@aqui-suena/api/domain/support/conversation/support-conversation";
import { SupportConversationAccess } from "@aqui-suena/api/domain/support/conversation/support-conversation-access";
import { InMemorySupportConversations } from "@aqui-suena/api/infrastructure/memory/support/in-memory-support-conversations";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-06T12:00:00Z");
const TTL = 24 * 60 * 60;

function flags(enabled: boolean) {
  return {
    async isEnabled(key: string) {
      return key === "supportConversations" ? enabled : false;
    },
  };
}

function answerer(result: SupportAnswer = { reply: "respuesta", fallback: false, links: [] }) {
  const calls: AnswerSupportQuestionInput[] = [];

  return {
    calls,
    async execute(input: AnswerSupportQuestionInput) {
      calls.push(input);

      return result;
    },
  };
}

function ids() {
  let next = 0;

  return () => {
    next += 1;

    return `id-${next}`;
  };
}

type FeedbackCalls = {
  lowConfidence: {
    message: string;
    suggestions: readonly unknown[];
    conversationId?: string;
  }[];
  accepted: { conversationId: string; message: string }[];
};

function feedbackRecorder(calls: FeedbackCalls) {
  return {
    async recordLowConfidence(input: FeedbackCalls["lowConfidence"][number]) {
      calls.lowConfidence.push(input);
    },
    async recordAccepted(input: FeedbackCalls["accepted"][number]) {
      calls.accepted.push(input);
    },
  };
}

async function chat(
  repository: SupportConversationRepository,
  overrides: {
    enabled?: boolean;
    answer?: ReturnType<typeof answerer>;
    onError?: (m: string, e: unknown) => void;
    feedback?: ReturnType<typeof feedbackRecorder>;
  } = {},
) {
  const answer = overrides.answer ?? answerer();

  const useCase = new SupportChat({
    conversations: repository,
    answer,
    flags: flags(overrides.enabled ?? true),
    access: new SupportConversationAccess({ conversations: repository, now: () => NOW }),
    now: () => NOW,
    generateId: ids(),
    createToken: () => "fixed-token-value",
    hashToken: (token) => hashConversationToken(token),
    retentionSeconds: TTL,
    ...(overrides.feedback === undefined ? {} : { feedback: overrides.feedback }),
    onError: overrides.onError,
  });

  return { useCase, answer };
}

async function append(repository: InMemorySupportConversations, count: number) {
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
      expiresAt: new Date(NOW.getTime() + TTL * 1000),
    });
  }
}

describe("SupportChat", () => {
  it("keeps the stateless answer when the flag is off and creates no rows", async () => {
    const repository = new InMemorySupportConversations();
    const { useCase, answer } = await chat(repository, { enabled: false });

    const result = await useCase.execute({
      message: "Busco tacos",
      locale: "es",
      actor: { ipHash: "ip-1" },
    });

    expect(result.status).toBe("ok");
    expect(result.status === "ok" ? result.conversation : null).toBeNull();
    expect(answer.calls[0]).toEqual({
      message: "Busco tacos",
      locale: "es",
      actor: { ipHash: "ip-1" },
    });
    await expect(repository.findById("id-1")).resolves.toBeNull();
  });

  it("creates an anonymous conversation with a hashed token and no history", async () => {
    const repository = new InMemorySupportConversations();
    const { useCase, answer } = await chat(repository);

    const result = await useCase.execute({
      message: "Busco tacos",
      locale: "es",
      actor: { ipHash: "ip-1" },
    });

    expect(result).toMatchObject({
      status: "ok",
      conversation: {
        id: "id-1",
        token: "fixed-token-value",
        expiresAt: new Date(NOW.getTime() + TTL * 1000),
      },
    });
    expect(answer.calls[0]?.history).toEqual([]);

    const conversation = await repository.findById("id-1");

    expect(conversation).toMatchObject({
      accountId: null,
      tokenHash: await hashConversationToken("fixed-token-value"),
      locale: "es",
      expiresAt: new Date(NOW.getTime() + TTL * 1000),
    });
    expect(conversation?.tokenHash).not.toBe("fixed-token-value");
    await expect(repository.countMessages("id-1")).resolves.toBe(2);
  });

  it("binds an authenticated conversation to the request account", async () => {
    const repository = new InMemorySupportConversations();
    const { useCase } = await chat(repository);

    await useCase.execute({
      message: "Busco tacos",
      locale: "es",
      actor: { accountId: "acc-1" },
    });

    await expect(repository.findById("id-1")).resolves.toMatchObject({ accountId: "acc-1" });
  });

  it("answers an authenticated follow-up with the recent history and appends the turn", async () => {
    const repository = new InMemorySupportConversations();
    await repository.create({
      id: "conv-1",
      accountId: "acc-1",
      tokenHash: await hashConversationToken("server-token"),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    await append(repository, 1);

    const { useCase, answer } = await chat(repository);

    const result = await useCase.execute({
      message: "¿Y los que están a domicilio?",
      locale: "es",
      actor: { accountId: "acc-1" },
      conversation: { conversationId: "conv-1" },
    });

    expect(result).toMatchObject({ status: "ok", conversation: { id: "conv-1" } });
    expect(result.status === "ok" ? result.conversation?.token : undefined).toBeUndefined();
    expect(result.status === "ok" ? result.conversation?.expiresAt : undefined).toEqual(
      new Date(NOW.getTime() + TTL * 1000),
    );
    expect(answer.calls[0]?.history).toEqual([
      { role: "user", content: "pregunta 0" },
      { role: "assistant", content: "respuesta 0" },
    ]);
    await expect(repository.countMessages("conv-1")).resolves.toBe(4);
    await expect(repository.findById("conv-1")).resolves.toMatchObject({
      expiresAt: new Date(NOW.getTime() + TTL * 1000),
    });
  });

  it("continues an anonymous conversation by echoing the provided token", async () => {
    const repository = new InMemorySupportConversations();
    const token = "client-token-value";

    await repository.create({
      id: "conv-1",
      accountId: null,
      tokenHash: await hashConversationToken(token),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    const { useCase } = await chat(repository);

    const result = await useCase.execute({
      message: "¿Y los que están a domicilio?",
      locale: "es",
      actor: {},
      conversation: { conversationId: "conv-1", conversationToken: token },
    });

    expect(result).toMatchObject({
      status: "ok",
      conversation: { id: "conv-1", token },
    });
  });

  it("answers not found for a wrong token without calling the model or writing", async () => {
    const repository = new InMemorySupportConversations();
    const token = "client-token-value";

    await repository.create({
      id: "conv-1",
      accountId: null,
      tokenHash: await hashConversationToken(token),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    const { useCase, answer } = await chat(repository);

    const result = await useCase.execute({
      message: "hola",
      locale: "es",
      actor: {},
      conversation: { conversationId: "conv-1", conversationToken: "wrong-token" },
    });

    expect(result).toEqual({ status: "not_found" });
    expect(answer.calls).toEqual([]);
    await expect(repository.countMessages("conv-1")).resolves.toBe(0);
  });

  it("rejects a conversation that reached the message limit", async () => {
    const repository = new InMemorySupportConversations();
    const token = "client-token-value";

    await repository.create({
      id: "conv-1",
      accountId: null,
      tokenHash: await hashConversationToken(token),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    await append(repository, 50);

    const { useCase, answer } = await chat(repository);

    const result = await useCase.execute({
      message: "otra pregunta",
      locale: "es",
      actor: {},
      conversation: { conversationId: "conv-1", conversationToken: token },
    });

    expect(result).toEqual({ status: "limit_reached" });
    expect(answer.calls).toEqual([]);
    await expect(repository.countMessages("conv-1")).resolves.toBe(100);
  });

  it("does not persist a turn the answer marks as not persistable", async () => {
    const repository = new InMemorySupportConversations();
    const answer = answerer({ reply: "bloqueado", fallback: true, links: [], persist: false });
    const { useCase } = await chat(repository, { answer });

    const result = await useCase.execute({ message: "hola", locale: "es", actor: {} });

    expect(result).toEqual({
      status: "ok",
      answer: { reply: "bloqueado", fallback: true, links: [], persist: false },
      conversation: null,
    });
    await expect(repository.findById("id-1")).resolves.toBeNull();
  });

  it("keeps the existing credential without persisting a declined turn", async () => {
    const repository = new InMemorySupportConversations();
    const token = "client-token-value";

    await repository.create({
      id: "conv-1",
      accountId: null,
      tokenHash: await hashConversationToken(token),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    await append(repository, 1);

    const answer = answerer({ reply: "bloqueado", fallback: true, links: [], persist: false });

    const { useCase } = await chat(repository, { answer });

    const result = await useCase.execute({
      message: "pendejo",
      locale: "es",
      actor: {},
      conversation: { conversationId: "conv-1", conversationToken: token },
    });

    expect(result).toMatchObject({
      status: "ok",
      conversation: { id: "conv-1", token },
    });
    await expect(repository.countMessages("conv-1")).resolves.toBe(2);
  });

  it("records accepted corrections and low-confidence offers with the conversation id", async () => {
    const repository = new InMemorySupportConversations();
    const calls: FeedbackCalls = { lowConfidence: [], accepted: [] };

    const suggestions = [
      {
        kind: "corrected_query" as const,
        label: '¿Quisiste decir "hamburguesa"?',
        query: "hoy quiero cenar hamburguesa",
      },
    ];

    await repository.create({
      id: "conv-1",
      accountId: null,
      tokenHash: await hashConversationToken("client-token-value"),
      locale: "es",
      createdAt: NOW,
      expiresAt: new Date(NOW.getTime() + 60_000),
    });

    const answer = answerer({
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions,
    });

    const { useCase } = await chat(repository, {
      answer,
      feedback: feedbackRecorder(calls),
    });

    await useCase.execute({
      message: "hoy quiero cenar hamburguesas",
      locale: "es",
      actor: {},
      conversation: { conversationId: "conv-1", conversationToken: "client-token-value" },
    });

    expect(calls.accepted).toEqual([
      { conversationId: "conv-1", message: "hoy quiero cenar hamburguesas" },
    ]);
    expect(calls.lowConfidence).toEqual([
      {
        message: "hoy quiero cenar hamburguesas",
        suggestions,
        conversationId: "conv-1",
      },
    ]);
  });

  it("records low-confidence suggestions for a newly created conversation", async () => {
    const repository = new InMemorySupportConversations();
    const calls: FeedbackCalls = { lowConfidence: [], accepted: [] };

    const suggestions = [
      {
        kind: "corrected_query" as const,
        label: '¿Quisiste decir "hamburguesa"?',
        query: "hoy quiero cenar hamburguesa",
      },
    ];

    const answer = answerer({
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions,
    });

    const { useCase } = await chat(repository, {
      answer,
      feedback: feedbackRecorder(calls),
    });

    const result = await useCase.execute({
      message: "hoy quiero cenar hamburguesas",
      locale: "es",
      actor: {},
    });

    expect(calls.accepted).toEqual([]);
    expect(calls.lowConfidence).toEqual([
      {
        message: "hoy quiero cenar hamburguesas",
        suggestions,
        conversationId: "id-1",
      },
    ]);
    expect(result).toMatchObject({ status: "ok", conversation: { id: "id-1" } });
  });

  it("records stateless low-confidence suggestions without a conversation", async () => {
    const repository = new InMemorySupportConversations();
    const calls: FeedbackCalls = { lowConfidence: [], accepted: [] };

    const suggestions = [
      {
        kind: "corrected_query" as const,
        label: '¿Quisiste decir "hamburguesa"?',
        query: "hoy quiero cenar hamburguesa",
      },
    ];

    const answer = answerer({
      reply: "No encontré negocios.",
      fallback: true,
      links: [],
      suggestions,
    });

    const { useCase } = await chat(repository, {
      enabled: false,
      answer,
      feedback: feedbackRecorder(calls),
    });

    await useCase.execute({ message: "hoy quiero cenar hamburguesas", locale: "es", actor: {} });

    expect(calls.accepted).toEqual([]);
    expect(calls.lowConfidence).toEqual([
      { message: "hoy quiero cenar hamburguesas", suggestions },
    ]);
  });

  it("still returns the answer when persistence fails", async () => {
    const base = new InMemorySupportConversations();
    const failures: string[] = [];

    const repository: SupportConversationRepository = {
      create: (input) => base.create(input),
      findById: (id) => base.findById(id),
      countMessages: (id) => base.countMessages(id),
      listRecentMessages: (input) => base.listRecentMessages(input),
      appendTurn: async () => {
        throw new Error("d1 down");
      },
      deleteExpired: (now) => base.deleteExpired(now),
      deleteForAccount: (accountId) => base.deleteForAccount(accountId),
    };

    const { useCase } = await chat(repository, {
      onError: (message) => failures.push(message),
    });

    const result = await useCase.execute({ message: "hola", locale: "es", actor: {} });

    expect(result).toMatchObject({ status: "ok", conversation: null });
    expect(failures).toEqual(["support-chat: conversation turn persistence failed"]);
  });
});
