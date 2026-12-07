import { apiPreconnectOrigin } from "@aqui-suena/web/app/api-origin";
import { describe, expect, it } from "vitest";

describe("apiPreconnectOrigin", () => {
  it("returns the origin of an absolute API base URL", () => {
    expect(apiPreconnectOrigin("https://api.example.com")).toBe("https://api.example.com");
    expect(apiPreconnectOrigin("https://api.example.com/")).toBe("https://api.example.com");
    expect(apiPreconnectOrigin("http://localhost:3001")).toBe("http://localhost:3001");
  });

  it("returns null when the base URL is same-origin or unset", () => {
    expect(apiPreconnectOrigin(undefined)).toBeNull();
    expect(apiPreconnectOrigin("")).toBeNull();
  });

  it("returns null for an invalid base URL", () => {
    expect(apiPreconnectOrigin("not a url")).toBeNull();
  });
});
