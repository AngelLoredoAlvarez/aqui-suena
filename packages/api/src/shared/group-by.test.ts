import { groupBy, indexFirst } from "@aqui-suena/api/shared/group-by";
import { describe, expect, it } from "vitest";

describe("groupBy", () => {
  it("keeps item order inside each group", () => {
    const groups = groupBy(
      [
        { id: "1", owner: "a" },
        { id: "2", owner: "b" },
        { id: "3", owner: "a" },
      ],
      (item) => item.owner,
    );

    expect(groups.get("a")?.map((item) => item.id)).toEqual(["1", "3"]);
    expect(groups.get("b")?.map((item) => item.id)).toEqual(["2"]);
    expect(groups.get("missing")).toBeUndefined();
  });
});

describe("indexFirst", () => {
  it("keeps the first item per key", () => {
    const index = indexFirst(
      [
        { id: "1", owner: "a" },
        { id: "2", owner: "a" },
        { id: "3", owner: "b" },
      ],
      (item) => item.owner,
    );

    expect(index.get("a")?.id).toBe("1");
    expect(index.get("b")?.id).toBe("3");
  });
});
