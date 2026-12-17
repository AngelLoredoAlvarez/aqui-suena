import { resolveSupabaseAuthConfig } from "@aqui-suena/web/app/supabase-auth-client";
import { describe, expect, it } from "vitest";

describe("resolveSupabaseAuthConfig", () => {
  it("returns null when either value is missing or blank", () => {
    expect(resolveSupabaseAuthConfig({})).toBeNull();
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "   ",
      }),
    ).toBeNull();
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toBeNull();
  });

  it("trims the configured url and anon key", () => {
    expect(
      resolveSupabaseAuthConfig({
        NEXT_PUBLIC_SUPABASE_URL: " https://example.supabase.co ",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: " anon-key ",
      }),
    ).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
  });
});
