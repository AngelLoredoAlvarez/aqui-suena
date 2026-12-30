import { categoryTone } from "@aqui-suena/ui/player-landing/utils/category-tone";
import { describe, expect, it } from "vitest";

describe("categoryTone", () => {
  it("colors each known business category with a theme token", () => {
    expect(categoryTone("food")).toBe("categoryFood");
    expect(categoryTone("beverages")).toBe("categoryRetail");
    expect(categoryTone("health")).toBe("categoryHealth");
    expect(categoryTone("auto-parts")).toBe("categoryRetail");
    expect(categoryTone("hardware")).toBe("categoryRetail");
    expect(categoryTone("computing")).toBe("categoryComputing");
    expect(categoryTone("clothing")).toBe("categoryRetail");
    expect(categoryTone("beauty")).toBe("categoryServices");
    expect(categoryTone("trades")).toBe("categoryServices");
    expect(categoryTone("professional")).toBe("categoryServices");
  });

  it("keeps the uncategorized bucket and unknown values neutral", () => {
    expect(categoryTone("other")).toBe("muted");
    expect(categoryTone("hobbies")).toBe("muted");
  });
});
