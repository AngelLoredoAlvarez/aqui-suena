import { DatabaseSync } from "node:sqlite";
import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import { AnswerSupportQuestion } from "@aqui-suena/api/domain/support/answer/use-cases/answer-support-question";
import { ConfiguredBudgetPolicy } from "@aqui-suena/api/domain/support/budget/ai-budget";
import { BudgetedSupportAnswerModel } from "@aqui-suena/api/domain/support/budget/budgeted-ai-models";
import { D1AiUsageLedger } from "@aqui-suena/api/infrastructure/support/d1/d1-ai-usage-ledger";
import { applyLocalMigrations } from "@aqui-suena/api/server/local/local-database";
import { createNodeSqliteD1 } from "@aqui-suena/api/server/local/node-sqlite-d1";
import { describe, expect, it } from "vitest";

class FakeAnswer implements SupportAnswerModel {
  readonly calls: SupportAnswerModelInput[] = [];

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    this.calls.push(input);

    return { text: "answer" };
  }
}

function fixture(dailyNeurons: number) {
  const database = new DatabaseSync(":memory:");

  applyLocalMigrations(database);

  const policy = new ConfiguredBudgetPolicy({
    ledger: new D1AiUsageLedger(createNodeSqliteD1(database)),
    config: { enabled: true, dailyNeurons, monthlyNeurons: 1_000, overage: "block" },
    now: () => new Date("2026-12-03T12:00:00Z"),
  });

  const answer = new FakeAnswer();

  const useCase = new AnswerSupportQuestion({
    plans: { retrieve: async () => [] },
    answer: new BudgetedSupportAnswerModel(answer, policy),
  });

  return { useCase, answer, database };
}

describe("support chat over the real AI budget ledger", () => {
  it("answers inside the budget and blocks the next call without billing it", async () => {
    const { useCase, answer, database } = fixture(30);

    const first = await useCase.execute({ message: "hola", locale: "es" });

    expect(first).toEqual({ reply: "answer", fallback: false, links: [] });
    expect(answer.calls).toHaveLength(1);

    const second = await useCase.execute({ message: "hola", locale: "es" });

    expect(second.fallback).toBe(true);
    expect(second.reply).toContain("límite de uso");
    expect(answer.calls).toHaveLength(1);
    expect(database.prepare("SELECT count, neuron_estimate FROM ai_usage").get()).toEqual({
      count: 1,
      neuron_estimate: 30,
    });
  });
});
