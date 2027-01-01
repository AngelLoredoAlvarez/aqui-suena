import {
  AccountEmailConflictError,
  type AccountRepository,
} from "@aqui-suena/api/domain/accounts/account-repository";
import type { UserDirectory } from "@aqui-suena/api/domain/accounts/user-directory";
import { createSupabaseClient } from "@aqui-suena/api/server/auth/supabase";
import type { SupabaseJwtVerifier } from "@aqui-suena/api/server/auth/supabase-jwt";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";
import type { Context } from "@aqui-suena/api/server/trpc/trpc";
import type { SupabaseClient } from "@supabase/supabase-js";

const ACCOUNT_ENSURE_TTL_MS = 30_000;

const ensuredAccounts = new WeakMap<AccountRepository, Map<string, number>>();

type ReclaimCandidate = {
  readonly id: string;
  readonly email_confirmed_at?: string | null;
  readonly confirmed_at?: string | null;
};

type ResolvedIdentity = {
  readonly id: string;
  readonly email: string | null;
  readonly accountId: string;
  readonly session: ReclaimCandidate;
};

async function hashClientIp(request: Request): Promise<string | undefined> {
  const ip = request.headers.get("cf-connecting-ip");

  if (ip === null) {
    return undefined;
  }

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hasConfirmedEmail(user: ReclaimCandidate): boolean {
  return user.email_confirmed_at != null || user.confirmed_at != null;
}

async function reclaimOrphanedAccount(
  conflict: AccountEmailConflictError,
  sessionUser: ReclaimCandidate,
  accounts: AccountRepository,
  users: UserDirectory | undefined,
): Promise<string | null> {
  if (users === undefined || !hasConfirmedEmail(sessionUser)) {
    return null;
  }

  const owner = await accounts.getById(conflict.ownerId);

  if (owner === null || owner.deletedAt != null) {
    return null;
  }

  if (await users.userExists(conflict.ownerId)) {
    return null;
  }

  await users.bindAccount(sessionUser.id, conflict.ownerId);

  return conflict.ownerId;
}

function ensureCacheFor(accounts: AccountRepository): Map<string, number> {
  let cache = ensuredAccounts.get(accounts);

  if (cache === undefined) {
    cache = new Map();
    ensuredAccounts.set(accounts, cache);
  }

  return cache;
}

export async function createContext(
  req: Request,
  supabase: SupabaseClient | null,
  accounts: AccountRepository,
  users?: UserDirectory,
  background?: BackgroundTasks,
  verifyJwt?: SupabaseJwtVerifier,
): Promise<Context> {
  const origin = new URL(req.url).origin;
  const clientIpHash = await hashClientIp(req);

  const authHeader = req.headers.get("authorization");

  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token || (supabase === null && verifyJwt === undefined)) {
    return { user: null, origin, clientIpHash, background };
  }

  let identity: ResolvedIdentity | null = null;

  if (verifyJwt !== undefined) {
    const claims = await verifyJwt(token).catch(() => null);

    if (claims !== null) {
      identity = {
        id: claims.sub,
        email: claims.email,
        accountId: claims.accountId ?? claims.sub,
        // Supabase only signs a session for a verified email, so the signed
        // token plays the role of the confirmation flag used by reclaim.
        session: {
          id: claims.sub,
          ...(claims.email === null ? {} : { email_confirmed_at: new Date().toISOString() }),
        },
      };
    } else if (supabase === null) {
      return { user: null, origin, clientIpHash, background };
    }
  }

  if (identity === null && supabase !== null) {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return { user: null, origin, clientIpHash, background };
    }

    identity = {
      id: data.user.id,
      email: data.user.email ?? null,
      accountId: (data.user.app_metadata?.account_id as string | undefined) ?? data.user.id,
      session: data.user,
    };
  }

  if (identity === null) {
    return { user: null, origin, clientIpHash, background };
  }

  if (identity.email === null) {
    throw new Error(
      `Account provisioning requires an email address (account ${identity.accountId})`,
    );
  }

  const email = identity.email;
  const cache = ensureCacheFor(accounts);
  let resolvedAccountId = identity.accountId;

  const cachedUntil = cache.get(resolvedAccountId);

  if (cachedUntil === undefined || cachedUntil <= Date.now()) {
    try {
      await accounts.ensure(resolvedAccountId, email);
      cache.set(resolvedAccountId, Date.now() + ACCOUNT_ENSURE_TTL_MS);
    } catch (error) {
      if (error instanceof AccountEmailConflictError) {
        const reclaimed = await reclaimOrphanedAccount(error, identity.session, accounts, users);

        if (reclaimed !== null) {
          resolvedAccountId = reclaimed;
          cache.set(resolvedAccountId, Date.now() + ACCOUNT_ENSURE_TTL_MS);
        } else {
          console.error("account provisioning: email already owned");
          throw error;
        }
      } else {
        throw error;
      }
    }
  }

  return {
    user: { id: identity.id, accountId: resolvedAccountId },
    origin,
    clientIpHash,
    background,
  };
}

export function createSupabaseFromEnv(
  url: string | undefined,
  anonKey: string | undefined,
): SupabaseClient | null {
  return createSupabaseClient(url, anonKey);
}
