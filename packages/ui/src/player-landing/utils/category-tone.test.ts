import { categoryTone } from "@aqui-suena/ui/player-landing/utils/category-tone";
import { describe, expect, it } from "vitest";

describe("categoryTone", () => {
  it("colors each known business category with its own theme token", () => {
    expect(categoryTone("food")).toBe("categoryFood");
    expect(categoryTone("health")).toBe("categoryHealth");
    expect(categoryTone("retail")).toBe("categoryRetail");
    expect(categoryTone("services")).toBe("categoryServices");
    expect(categoryTone("computing")).toBe("categoryComputing");
  });

  it("keeps the uncategorized bucket and unknown values neutral", () => {
    expect(categoryTone("other")).toBe("muted");
    expect(categoryTone("hobbies")).toBe("muted");
  });
});
