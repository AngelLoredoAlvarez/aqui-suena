import {
  AccountEmailConflictError,
  type AccountRepository,
} from "@aqui-suena/api/domain/accounts/account-repository";
import type { UserDirectory } from "@aqui-suena/api/domain/accounts/user-directory";
import { createSupabaseClient } from "@aqui-suena/api/server/auth/supabase";
import type { Context } from "@aqui-suena/api/server/trpc/trpc";
import type { SupabaseClient, User } from "@supabase/supabase-js";

async function hashClientIp(request: Request): Promise<string | undefined> {
  const ip = request.headers.get("cf-connecting-ip");

  if (ip === null) {
    return undefined;
  }

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hasConfirmedEmail(user: User): boolean {
  return user.email_confirmed_at != null || user.confirmed_at != null;
}

async function reclaimOrphanedAccount(
  conflict: AccountEmailConflictError,
  sessionUser: User,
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

export async function createContext(
  req: Request,
  supabase: SupabaseClient | null,
  accounts: AccountRepository,
  users?: UserDirectory,
): Promise<Context> {
  const origin = new URL(req.url).origin;
  const clientIpHash = await hashClientIp(req);

  const authHeader = req.headers.get("authorization");

  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token || !supabase) {
    return { user: null, origin, clientIpHash };
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return { user: null, origin, clientIpHash };
  }

  const accountId = (data.user.app_metadata?.account_id as string | undefined) ?? data.user.id;

  const email = data.user.email ?? null;

  if (email === null) {
    throw new Error(`Account provisioning requires an email address (account ${accountId})`);
  }

  let resolvedAccountId = accountId;

  try {
    await accounts.ensure(accountId, email);
  } catch (error) {
    if (error instanceof AccountEmailConflictError) {
      const reclaimed = await reclaimOrphanedAccount(error, data.user, accounts, users);

      if (reclaimed !== null) {
        resolvedAccountId = reclaimed;
      } else {
        console.error("account provisioning: email already owned");
        throw error;
      }
    } else {
      throw error;
    }
  }

  return { user: { id: data.user.id, accountId: resolvedAccountId }, origin, clientIpHash };
}

export function createSupabaseFromEnv(
  url: string | undefined,
  anonKey: string | undefined,
): SupabaseClient | null {
  return createSupabaseClient(url, anonKey);
}
