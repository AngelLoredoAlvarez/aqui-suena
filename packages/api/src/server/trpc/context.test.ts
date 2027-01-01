import { AccountEmailConflictError } from "@aqui-suena/api/domain/accounts/account-repository";
import type { UserDirectory } from "@aqui-suena/api/domain/accounts/user-directory";
import { InMemoryAccountRepository } from "@aqui-suena/api/infrastructure/memory/accounts/in-memory-account-repository";
import { createContext } from "@aqui-suena/api/server/trpc/context";
import { describe, expect, it, vi } from "vitest";

type MockSupabase = import("@supabase/supabase-js").SupabaseClient;

function supabaseWith(user: unknown): MockSupabase {
  return {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }) },
  } as unknown as MockSupabase;
}

function usersWith(options: { exists: boolean }) {
  const users = {
    deleteUser: vi.fn().mockResolvedValue(undefined),
    userExists: vi.fn().mockResolvedValue(options.exists),
    bindAccount: vi.fn().mockResolvedValue(undefined),
  };

  return users satisfies UserDirectory;
}

function rejectingSupabase(): MockSupabase {
  return {
    auth: {
      getUser: vi
        .fn()
        .mockResolvedValue({ data: { user: null }, error: new Error("invalid token") }),
    },
  } as unknown as MockSupabase;
}

function requestWith(authorization?: string): Request {
  return new Request("http://localhost/trpc", {
    ...(authorization === undefined ? {} : { headers: { authorization } }),
  });
}

describe("createContext", () => {
  it("returns null user without provisioning when there is no Authorization header", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const ctx = await createContext(requestWith(), null, accounts);

    expect(ctx.user).toBeNull();
    expect(await accounts.getById("u1")).toBeNull();
  });

  it("hashes the edge client IP without exposing the raw value", async () => {
    const accounts = new InMemoryAccountRepository([]);
    const request = new Request("http://localhost/trpc", {
      headers: { "cf-connecting-ip": "203.0.113.9" },
    });

    const ctx = await createContext(request, null, accounts);

    expect(ctx.clientIpHash).toMatch(/^[a-f0-9]{64}$/);
    expect(ctx.clientIpHash).not.toContain("203.0.113.9");
  });

  it("omits the client hash when the edge header is absent", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const ctx = await createContext(requestWith(), null, accounts);

    expect(ctx.clientIpHash).toBeUndefined();
  });

  it("returns null user without provisioning when the token is invalid", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const ctx = await createContext(requestWith("Bearer bad-token"), rejectingSupabase(), accounts);

    expect(ctx.user).toBeNull();
    expect(await accounts.getById("u1")).toBeNull();
  });

  it("provisions the account and returns the session user", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const supabase = supabaseWith({ id: "u1", email: "Owner@Example.com" });

    const ctx = await createContext(requestWith("Bearer good-token"), supabase, accounts);

    expect(ctx.user).toEqual({ id: "u1", accountId: "u1" });
    expect(await accounts.getById("u1")).toEqual({
      id: "u1",
      email: "owner@example.com",
      planId: "community",
      locale: "es-MX",
      renewalRemindersEnabled: true,
    });
  });

  it("provisions under the app_metadata account id when the session carries one", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const supabase = supabaseWith({
      id: "u1",
      email: "owner@example.com",
      app_metadata: { account_id: "acc-1" },
    });

    const ctx = await createContext(requestWith("Bearer good-token"), supabase, accounts);

    expect(ctx.user).toEqual({ id: "u1", accountId: "acc-1" });
    expect(await accounts.getById("acc-1")).not.toBeNull();
    expect(await accounts.getById("u1")).toBeNull();
  });

  it("rejects a session without an email and creates no account", async () => {
    const accounts = new InMemoryAccountRepository([]);

    const supabase = supabaseWith({ id: "u1" });

    await expect(
      createContext(requestWith("Bearer good-token"), supabase, accounts),
    ).rejects.toThrow(/email/i);

    expect(await accounts.getById("u1")).toBeNull();
  });

  it("propagates an email conflict without logging account ids", async () => {
    const accounts = new InMemoryAccountRepository([
      { id: "acc-old", email: "taken@example.com", planId: "community", locale: "es-MX" },
    ]);

    const supabase = supabaseWith({ id: "u1", email: "taken@example.com" });

    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      createContext(requestWith("Bearer good-token"), supabase, accounts),
    ).rejects.toBeInstanceOf(AccountEmailConflictError);

    expect(log).toHaveBeenCalledWith("account provisioning: email already owned");

    log.mockRestore();
  });

  it("reclaims an orphaned account when the owning login no longer exists", async () => {
    const accounts = new InMemoryAccountRepository([
      { id: "acc-old", email: "owner@example.com", planId: "trades", locale: "es-MX" },
    ]);
    const users = usersWith({ exists: false });
    const supabase = supabaseWith({
      id: "u1",
      email: "Owner@Example.com",
      email_confirmed_at: "2026-12-17T00:00:00Z",
    });

    const ctx = await createContext(requestWith("Bearer good-token"), supabase, accounts, users);

    expect(ctx.user).toEqual({ id: "u1", accountId: "acc-old" });
    expect(await accounts.getById("acc-old")).toMatchObject({ email: "owner@example.com" });
    expect(await accounts.getById("u1")).toBeNull();
    expect(users.bindAccount).toHaveBeenCalledWith("u1", "acc-old");
  });

  it("keeps the conflict when the owning login still exists", async () => {
    const accounts = new InMemoryAccountRepository([
      { id: "acc-old", email: "taken@example.com", planId: "community", locale: "es-MX" },
    ]);
    const users = usersWith({ exists: true });
    const supabase = supabaseWith({
      id: "u1",
      email: "taken@example.com",
      email_confirmed_at: "2026-12-17T00:00:00Z",
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      createContext(requestWith("Bearer good-token"), supabase, accounts, users),
    ).rejects.toBeInstanceOf(AccountEmailConflictError);

    expect(users.bindAccount).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith("account provisioning: email already owned");

    log.mockRestore();
  });

  it("does not reclaim when the session email is unconfirmed", async () => {
    const accounts = new InMemoryAccountRepository([
      { id: "acc-old", email: "taken@example.com", planId: "community", locale: "es-MX" },
    ]);
    const users = usersWith({ exists: false });
    const supabase = supabaseWith({ id: "u1", email: "taken@example.com" });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      createContext(requestWith("Bearer good-token"), supabase, accounts, users),
    ).rejects.toBeInstanceOf(AccountEmailConflictError);

    expect(users.userExists).not.toHaveBeenCalled();
    expect(users.bindAccount).not.toHaveBeenCalled();

    log.mockRestore();
  });

  it("does not reclaim a deleted account tombstone", async () => {
    const accounts = new InMemoryAccountRepository([
      {
        id: "acc-old",
        email: "taken@example.com",
        planId: "community",
        locale: "es-MX",
        deletedAt: new Date("2026-12-16T00:00:00Z"),
      },
    ]);
    const users = usersWith({ exists: false });
    const supabase = supabaseWith({
      id: "u1",
      email: "taken@example.com",
      email_confirmed_at: "2026-12-17T00:00:00Z",
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      createContext(requestWith("Bearer good-token"), supabase, accounts, users),
    ).rejects.toBeInstanceOf(AccountEmailConflictError);

    expect(users.userExists).not.toHaveBeenCalled();
    expect(users.bindAccount).not.toHaveBeenCalled();

    log.mockRestore();
  });
});

describe("createContext local JWKS verification", () => {
  it("trusts the verifier claims and skips the remote getUser", async () => {
    const accounts = new InMemoryAccountRepository([]);
    const supabase = supabaseWith({ id: "remote-user", email: "remote@example.com" });
    const verifyJwt = vi
      .fn()
      .mockResolvedValue({ sub: "u1", email: "owner@example.com", accountId: "acc-1" });

    const ctx = await createContext(
      requestWith("Bearer good-token"),
      supabase,
      accounts,
      undefined,
      undefined,
      verifyJwt,
    );

    expect(ctx.user).toEqual({ id: "u1", accountId: "acc-1" });
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
    expect(await accounts.getById("acc-1")).not.toBeNull();
  });

  it("falls back to the remote check when local verification declines", async () => {
    const accounts = new InMemoryAccountRepository([]);
    const supabase = supabaseWith({ id: "u1", email: "owner@example.com" });
    const verifyJwt = vi.fn().mockResolvedValue(null);

    const ctx = await createContext(
      requestWith("Bearer good-token"),
      supabase,
      accounts,
      undefined,
      undefined,
      verifyJwt,
    );

    expect(ctx.user).toEqual({ id: "u1", accountId: "u1" });
    expect(supabase.auth.getUser).toHaveBeenCalledWith("good-token");
  });

  it("rejects locally declined tokens when no remote client exists", async () => {
    const accounts = new InMemoryAccountRepository([]);
    const verifyJwt = vi.fn().mockResolvedValue(null);

    const ctx = await createContext(
      requestWith("Bearer good-token"),
      null,
      accounts,
      undefined,
      undefined,
      verifyJwt,
    );

    expect(ctx.user).toBeNull();
    expect(await accounts.getById("u1")).toBeNull();
  });
});

describe("createContext account provisioning cache", () => {
  it("ensures an account once across consecutive requests", async () => {
    const accounts = new InMemoryAccountRepository([]);
    const ensure = vi.spyOn(accounts, "ensure");
    const supabase = supabaseWith({ id: "u1", email: "owner@example.com" });

    await createContext(requestWith("Bearer token"), supabase, accounts);
    await createContext(requestWith("Bearer token"), supabase, accounts);

    expect(ensure).toHaveBeenCalledTimes(1);
  });

  it("re-checks the account after the cache window expires", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));

    try {
      const accounts = new InMemoryAccountRepository([]);
      const ensure = vi.spyOn(accounts, "ensure");
      const supabase = supabaseWith({ id: "u1", email: "owner@example.com" });

      await createContext(requestWith("Bearer token"), supabase, accounts);
      vi.advanceTimersByTime(30_001);
      await createContext(requestWith("Bearer token"), supabase, accounts);

      expect(ensure).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
