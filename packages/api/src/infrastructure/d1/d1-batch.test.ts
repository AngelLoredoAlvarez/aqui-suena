import {
  D1_BOUND_PARAMETER_LIMIT,
  selectInChunks,
} from "@aqui-suena/api/infrastructure/d1/d1-batch";
import { describe, expect, it } from "vitest";

describe("selectInChunks", () => {
  it("returns no chunk for an empty id list", () => {
    expect(selectInChunks([])).toEqual([]);
  });

  it("keeps a list within the bound in a single chunk", () => {
    const ids = Array.from({ length: D1_BOUND_PARAMETER_LIMIT }, (_, index) => `id-${index}`);

    expect(selectInChunks(ids)).toEqual([ids]);
  });

  it("splits a list past the bound into ordered chunks", () => {
    const ids = Array.from({ length: D1_BOUND_PARAMETER_LIMIT + 1 }, (_, index) => `id-${index}`);

    const chunks = selectInChunks(ids);

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(D1_BOUND_PARAMETER_LIMIT);
    expect(chunks[1]).toEqual([`id-${D1_BOUND_PARAMETER_LIMIT}`]);
  });
});
