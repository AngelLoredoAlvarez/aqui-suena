import {
  AccountEmailConflictError,
  type AccountRepository,
} from "@aqui-suena/api/domain/accounts/account-repository";
import { createSupabaseClient } from "@aqui-suena/api/server/auth/supabase";
import type { Context } from "@aqui-suena/api/server/trpc/trpc";
import type { SupabaseClient } from "@supabase/supabase-js";

async function hashClientIp(request: Request): Promise<string | undefined> {
  const ip = request.headers.get("cf-connecting-ip");

  if (ip === null) {
    return undefined;
  }

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function createContext(
  req: Request,
  supabase: SupabaseClient | null,
  accounts: AccountRepository,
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

  try {
    await accounts.ensure(accountId, email);
  } catch (error) {
    if (error instanceof AccountEmailConflictError) {
      console.error("account provisioning: email already owned");
    }

    throw error;
  }

  return { user: { id: data.user.id, accountId }, origin, clientIpHash };
}

export function createSupabaseFromEnv(
  url: string | undefined,
  anonKey: string | undefined,
): SupabaseClient | null {
  return createSupabaseClient(url, anonKey);
}
