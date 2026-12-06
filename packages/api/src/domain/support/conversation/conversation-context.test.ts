import {
  buildConversationContext,
  MAX_CONTEXT_CHARACTERS,
  MAX_CONTEXT_MESSAGES,
} from "@aqui-suena/api/domain/support/conversation/conversation-context";
import { describe, expect, it } from "vitest";

function message(role: "user" | "assistant", content: string) {
  return { role, content };
}

describe("buildConversationContext", () => {
  it("keeps the stored order and the role of every message", () => {
    const context = buildConversationContext([
      message("user", "Busco tacos abiertos"),
      message("assistant", "Encontré Tacos El Profe."),
      message("user", "¿Y los que están a domicilio?"),
    ]);

    expect(context).toEqual([
      { role: "user", content: "Busco tacos abiertos" },
      { role: "assistant", content: "Encontré Tacos El Profe." },
      { role: "user", content: "¿Y los que están a domicilio?" },
    ]);
  });

  it("returns no history for an empty conversation", () => {
    expect(buildConversationContext([])).toEqual([]);
  });

  it("keeps at most the last twelve messages", () => {
    const messages = Array.from({ length: 20 }, (_, index) =>
      message(index % 2 === 0 ? "user" : "assistant", `turno ${index}`),
    );

    const context = buildConversationContext(messages);

    expect(context).toHaveLength(MAX_CONTEXT_MESSAGES);
    expect(context[0]?.content).toBe("turno 8");
    expect(context.at(-1)?.content).toBe("turno 19");
  });

  it("drops the oldest messages until the history fits the character budget", () => {
    const recent = "x".repeat(MAX_CONTEXT_CHARACTERS / 2);
    const oldest = "y".repeat(MAX_CONTEXT_CHARACTERS / 2);

    const context = buildConversationContext([
      message("user", oldest),
      message("assistant", recent),
      message("user", recent),
    ]);

    expect(context).toEqual([
      { role: "assistant", content: recent },
      { role: "user", content: recent },
    ]);
  });

  it("truncates a single message larger than the whole budget", () => {
    const context = buildConversationContext([
      message("assistant", "z".repeat(MAX_CONTEXT_CHARACTERS + 120)),
    ]);

    expect(context).toHaveLength(1);
    expect(context[0]?.content).toHaveLength(MAX_CONTEXT_CHARACTERS);
  });
});
