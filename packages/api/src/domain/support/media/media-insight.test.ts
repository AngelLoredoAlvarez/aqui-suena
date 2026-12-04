import {
  parseMediaInsightKind,
  parseMediaInsightStatus,
  parseMediaInsightVisibility,
} from "@aqui-suena/api/domain/support/media/media-insight";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it } from "vitest";

function expectInvalidField(parse: () => unknown, field: string): void {
  try {
    parse();
  } catch (error) {
    expect(error).toBeInstanceOf(DataIntegrityError);
    expect((error as DataIntegrityError).field).toBe(field);

    return;
  }

  throw new Error(`expected ${field} to be rejected`);
}

describe("media insight parsers", () => {
  it("accepts the known kind, visibility and status values", () => {
    expect(parseMediaInsightKind("flyer")).toBe("flyer");
    expect(parseMediaInsightKind("work")).toBe("work");
    expect(parseMediaInsightKind("product")).toBe("product");
    expect(parseMediaInsightVisibility("public")).toBe("public");
    expect(parseMediaInsightVisibility("private")).toBe("private");
    expect(parseMediaInsightStatus("pending")).toBe("pending");
    expect(parseMediaInsightStatus("ready")).toBe("ready");
    expect(parseMediaInsightStatus("failed")).toBe("failed");
  });

  it("rejects unknown persisted enum values with the field name", () => {
    expectInvalidField(() => parseMediaInsightKind("logo"), "kind");
    expectInvalidField(() => parseMediaInsightVisibility("shared"), "visibility");
    expectInvalidField(() => parseMediaInsightStatus("processing"), "status");
    expectInvalidField(() => parseMediaInsightKind(null), "kind");
  });
});
