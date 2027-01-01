import { egressSignal } from "@aqui-suena/api/shared/egress";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const fetchWithEgressTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: init?.signal ?? egressSignal() });

// Supabase Auth client factory (T4 stack). The factory is env-agnostic so each
// platform supplies its own pair: the server reads SUPABASE_URL/ANON_KEY,
// web bakes NEXT_PUBLIC_SUPABASE_*, native bakes EXPO_PUBLIC_SUPABASE_*.
//
// Returns null until both are configured, so the app boots and tests run
// without a Supabase project. Full auth flows (SSR session refresh, native
// storage adapter, sign-in/sign-up) land with the owner-portal module; this
// is the shared, null-safe seam they build on.
export function createSupabaseClient(
  url: string | undefined,
  anonKey: string | undefined,
): SupabaseClient | null {
  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, { global: { fetch: fetchWithEgressTimeout } });
}

/**
 * Admin client for identity operations that need the service role. Stateless on
 * purpose: a Worker request must never persist or refresh a session.
 */
export function createSupabaseAdminClient(
  url: string | undefined,
  secretKey: string | undefined,
): SupabaseClient | null {
  if (!url || !secretKey) {
    return null;
  }

  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: fetchWithEgressTimeout },
  });
}
