import { parseAllowedOrigins } from "@aqui-suena/api/server/env";
import { DEFAULT_ALLOWED_ORIGINS } from "@aqui-suena/api/server/http/middleware/cors";
import { describe, expect, it } from "vitest";

describe("parseAllowedOrigins", () => {
  it("falls back to the three platform origins when the variable is absent", () => {
    expect(parseAllowedOrigins(undefined)).toEqual(DEFAULT_ALLOWED_ORIGINS);
  });

  it("treats an empty variable as absent", () => {
    expect(parseAllowedOrigins("   ")).toEqual(DEFAULT_ALLOWED_ORIGINS);
  });

  it("splits on commas, trims and dedupes", () => {
    expect(
      parseAllowedOrigins(
        " https://aqui-suena.app , https://admin.aqui-suena.app ,https://aqui-suena.app ",
      ),
    ).toEqual(["https://aqui-suena.app", "https://admin.aqui-suena.app"]);
  });
});
