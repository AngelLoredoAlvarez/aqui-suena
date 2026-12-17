# Fix: reclaim orphaned accounts on sign-in

Objective: stop the email-conflict guard from locking out a verified session when
the `accounts` row survives after its Supabase auth user was deleted. Branch
`fix/orphaned-account-reclaim`; commits withheld until explicitly authorized;
runner `pnpm --filter @aqui-suena/api test`.

## Specs

- **S1 — Conflict guard stays fail-closed.** An email owned by another account
  id still fails with `AccountEmailConflictError` and the generic
  `account provisioning: email already owned` log when the session email is not
  confirmed, the owning account is missing or a tombstone, the identity
  directory is unavailable, or the owning Supabase user still exists.
- **S2 — Reclaim only orphaned accounts.** When the session email is confirmed,
  the owning `accounts` row exists and is not deleted, and the identity provider
  reports that the owning Supabase user no longer exists, provisioning binds the
  current auth user to the existing account id through
  `app_metadata.account_id`. The current request resolves to that account id,
  no second account row is created, and ownership of existing rows is preserved.
- **S3 — Identity deletion uses the authenticated login id.** `account.delete`
  passes both `ctx.user.accountId` and `ctx.user.id`; `DeleteAccount` deletes the
  Supabase login by the user id, so accounts bound to a different account id
  through `app_metadata.account_id` cannot leave the login alive.
- **S4 — Identity directory port.** `UserDirectory` exposes `userExists` and
  `bindAccount` alongside `deleteUser`. `SupabaseUserDirectory` maps missing
  users (`404` / `user_not_found`) to absent, calls
  `admin.updateUserById(userId, { app_metadata: { account_id } })` for binding,
  and raises typed `UserLookupError` / `UserAccountBindingError` for any other
  failure. `createApp` wires an admin-backed directory when the secret key is
  configured and accepts an injected directory for tests.

## Tasks

- T1 — Regression tests for context conflict paths, directory adapter methods,
  account-router deletion arguments and distinct login/account deletion ids.
  Route: inline. Done: focused suite failed on the new expectations before code
  changes (RED), then passed after implementation (GREEN).
- T2 — Port and Supabase adapter methods. Route: inline. Done: S4 covered.
- T3 — Context reclaim and fail-closed guards. Route: inline. Done: S1, S2
  covered.
- T4 — Delete account by authenticated user id. Route: inline. Done: S3 covered.
- T5 — App wiring and docs (`SPEC-owner-portal`, `README`). Route: inline. Done:
  typecheck, Biome and dependency-cruiser clean.

## Log

- L1 — Diagnosis from read-only staging inspection: D1 held an `accounts` row
  for an email whose owning Supabase auth user no longer existed, while staging
  Supabase had a single newer Google auth user with the same email. Provisioning
  tried to insert the new user id and hit the `accounts.email` unique constraint,
  so every authenticated request failed in `createContext`.
- L2 — Decision: preserve the no-adoption guard for live owners; reclaim only
  when the owner row is not a tombstone, the session email is confirmed and the
  admin API confirms the owning login is missing. Binding uses the existing
  `app_metadata.account_id` resolution path instead of a schema migration.
- L3 — Verification (2026-12-17): focused files 39 tests passed; full API suite
  300 files / 2965 tests passed; `pnpm --filter @aqui-suena/api typecheck` clean;
  Biome check on changed files clean; `pnpm arch` reported no violations
  (1199 modules, 3747 dependencies). Staging D1 was not modified; the existing
  orphan row should self-heal on the first authenticated request after deploy.
