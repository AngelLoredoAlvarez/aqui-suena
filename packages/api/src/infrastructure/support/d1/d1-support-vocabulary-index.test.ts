import { D1SupportVocabularyIndex } from "@aqui-suena/api/infrastructure/support/d1/d1-support-vocabulary-index";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

describe("D1SupportVocabularyIndex", () => {
  it("looks up bounded candidates by normalized, phonetic and prefix keys", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("support_vocabulary_terms")) {
        return { all: [{ term: "hamburguesa" }, { term: "hamburguesas" }] };
      }

      return {};
    });
    const index = new D1SupportVocabularyIndex(fake.db);

    expect(await index.candidates("hamburgueza", 999)).toEqual(["hamburguesa", "hamburguesas"]);

    const statement = fake.statements.find((entry) =>
      entry.sql.includes("support_vocabulary_terms"),
    );

    expect(statement).toBeDefined();
    expect(normalizeSql(statement?.sql)).toContain("JOIN businesses b ON b.id = t.business_id");
    expect(normalizeSql(statement?.sql)).toContain("b.hidden_at IS NULL");
    expect(normalizeSql(statement?.sql)).toContain("LIMIT ?");
    expect(statement?.params).toEqual([
      "hamburgueza",
      "hamvurguesa",
      "hamvurguesa",
      "amvurguesa",
      "ham",
      200,
    ]);
  });

  it("detects an empty index from unusable rows", async () => {
    const fake = new FakeD1Database(() => ({ all: [{ id: "not-a-term" }] }));
    const index = new D1SupportVocabularyIndex(fake.db);

    expect(await index.hasEntries()).toBe(false);
  });
});
