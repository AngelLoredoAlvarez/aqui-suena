# Spec: onboarding-reminder — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-29), migration pending apply.** The in-product zero-business state, menu destination, reminder email template, eligibility repository, use case and scheduled job ship on branch `feature/onboarding-reminder`. Migration `0026` adds `account_preferences.onboarding_reminder_sent_at`; it has not been applied to staging or production. Business registration capture screens, account provisioning and the transactional email pipeline already exist.

Design source: `docs/designs/screens/movil/s05-registro-del-negocio-y-eleccion-de-plan.md` (`MiNegocioVacio`, 5.1) and `docs/designs/screens/{movil,tablet}/s07-mis-negocios-y-administracion.md` (menu and business list states).

## Objective

Remind registered accounts that confirmed their email but have not registered a business, without interrupting listening and without an aggressive drip campaign. Success means:

- A confirmed account with zero businesses reaches a clear, designed empty state at `/owner` from the signed-in menu and can start registration in one press.
- An eligible account receives at most one localized onboarding reminder email after 48 hours without a business, linking back to `/owner`.
- Accounts with a business, deleted accounts and already-reminded accounts never receive the reminder.

## Scope

- Shared `/owner` screen on web and mobile:
  - Authenticated, zero businesses: the designed `MiNegocioVacio` empty state with store icon, title, supporting copy, primary `Registrar mi negocio` CTA to `/owner/register` and the secondary sign-out action.
  - Authenticated, one or more businesses: a minimal `Mis negocios` list of the account's businesses (name and category) so the route is never broken for accounts outside the reminder cohort.
  - Loading and error states with retry; unauthenticated sessions go to `/login`.
- Signed-in menu `Mis negocios` navigates to `/owner` through the shared `useMenuAuthActions` contract on every web and mobile entry point.
- `onboarding-reminder` email template in `es-MX` and `en` with a single CTA to `/owner`.
- Eligibility and dedupe repository plus `ProcessOnboardingReminders` use case and `runOnboardingReminders` scheduled job.
- Persisted `onboarding_reminder_sent_at` timestamp on `account_preferences` (one nullable timestamp column).
- Unit, route and adapter tests; README and spec updates.

Out of scope: the full `Mis negocios` / business administration screens (7.2–7.9), the account-deletion screen (10.3), registration draft persistence, push notifications, WhatsApp/SMS, recurring reminders or a second follow-up, a preference center, and editing businesses from `/owner`.

## Requirements

- **S1 — Signed-in empty state.** An authenticated account with zero businesses sees `/owner` with the `MiNegocioVacio` content: store icon, `Aún no has registrado tu negocio`, `Regístralo para aparecer en Aquí Suena. Solo te toma unos minutos.`, a primary `Registrar mi negocio` CTA that opens `/owner/register`, and a `Cerrar sesión` action that signs out and returns to `/`.
- **S2 — Accounts with businesses.** An authenticated account with one or more businesses sees the `Mis negocios` title and its business names with localized category labels; `/owner` never renders the empty state for them.
- **S3 — Loading, error and session states.** While the business list loads, `/owner` renders a loading placeholder; a failed load shows an alert with a retry action; an unauthenticated session is sent to `/login`; a loading session waits without flashing the empty state.
- **S4 — Menu destination.** `Mis negocios` in every signed-in menu (web landing, web shared header dialog, web `/menu`, mobile landing, mobile header dialog, mobile `/menu`) closes the menu and navigates to `/owner`. `Eliminar cuenta` remains unwired until its screen exists.
- **S5 — Email template.** A new `onboarding-reminder` transactional template exists in `es-MX` and `en`, with a single primary CTA (`Registrar mi negocio` / `Register my business`) built from the configured app URL plus `/owner`, and the standard support footer. Copy is short, warm and free of fake urgency or discounts; it never fabricates plan or business data.
- **S6 — Eligibility.** The reminder sweep selects accounts that are not deleted (`deleted_at IS NULL`), were created at least 48 hours before the sweep, have no `onboarding_reminder_sent_at`, and have no rows in `businesses`. Candidates are ordered oldest first and capped by a batch limit.
- **S7 — One reminder per account.** The reminder timestamp is written only after the email send succeeds. A failed send leaves the account unmarked for a later retry; one failing account never aborts the rest of the batch. Once marked, the account is never selected again.
- **S8 — Locale and link config.** The email uses the account's stored locale (`es-MX` default, `en` otherwise). Email owner-portal links point to `/owner` instead of the dead `/panel` path.
- **S9 — Scheduled execution.** `runOnboardingReminders` runs inside the existing 15-minute scheduled handler with a bounded batch and logs when email is unconfigured or an account fails, without throwing out of the sweep.
- **S10 — Empty-state copy and a11y.** All user-facing strings ship in the es/en dictionaries; the empty-state CTA and sign-out action are keyboard-accessible buttons with explicit labels, and the screen scales with the shared layout and fitted text rules.

## Tech Stack

TypeScript strict, React + Tamagui shared UI (`packages/ui`), Next.js App Router web (`apps/web`), Expo Router native (`apps/mobile`), tRPC client + TanStack Query, Hono/tRPC Worker API (`packages/api`), Drizzle + SQLite/D1 (`packages/db`), Valibot, Resend email pipeline.

## Commands

```
UI tests:      pnpm --filter @aqui-suena/ui test
Web tests:     pnpm --filter web test
Mobile tests:  pnpm --filter mobile test
API tests:     pnpm --filter @aqui-suena/api test
Typecheck:     pnpm -r typecheck
Lint:          pnpm exec biome check --write .
Architecture:  pnpm arch
Migration:     pnpm --filter @aqui-suena/db db:generate
```

## Project Structure

```
packages/ui/src/owner/                         shared /owner states, hook port and routes
apps/web/app/owner/page.tsx                    web /owner route
apps/mobile/app/owner/index.tsx                native /owner route
packages/ui/src/menu/                          signed-in menu actions and navigation helper
packages/api/src/client/owner.ts               businesses.listMine client query
packages/api/src/domain/accounts/              reminder eligibility use case and notifier port
packages/api/src/infrastructure/accounts/      D1/in-memory reminder repository
packages/api/src/infrastructure/email/         onboarding-reminder template copy and metadata
packages/api/src/server/jobs/                  runOnboardingReminders scheduled job
packages/db/src/schema/accounts.ts             onboarding_reminder_sent_at column
packages/db/migrations/                        generated migration
docs/specs/SPEC-onboarding-reminder.md         this contract
odd/tasks/feat-onboarding-reminder.md          task tracker
```

## Code Style

Keep the domain independent from the transport and UI: the use case depends on a small repository port and the `AccountNotifier` port; D1/Resend/Tamagui live in adapters. Route components only translate navigation callbacks.

```ts
export interface OnboardingReminderRepository {
  listCandidates(input: {
    createdBefore: Date;
    limit: number;
  }): Promise<OnboardingReminderCandidate[]>;
  markSent(accountId: string, sentAt: Date): Promise<void>;
}
```

## Testing Strategy

- Shared UI tests: `packages/ui/src/owner/*.test.tsx` cover empty, list, loading, error/retry and sign-out behavior; menu tests cover `onMyBusinesses` routing.
- Web/mobile route tests cover `/owner` wiring and redirect to `/login`; shell tests verify the menu action reaches `/owner`.
- API tests cover eligibility filtering (deleted, has business, already reminded, too new, locale), send-failure retry semantics, batch limit, email template in both locales, D1 repository SQL behavior and the scheduled job guards.
- i18n parity test guards new copy in both locales.

## Boundaries

- Always: require the authenticated session for `/owner`; scope `businesses.listMine` to the session; skip tombstoned accounts and accounts with businesses; mark the reminder only after a successful send; keep one reminder per account; ship es/en copy; run focused tests, typecheck, Biome and architecture checks.
- Ask first: adding a second reminder or any recurring sequence, adding a preferences/unsubscribe UI, changing notification entitlement rules.
- Never: send push/WhatsApp/SMS for this cohort, interrupt the landing/player with modals, show fake plan or business data, expose another account's businesses, or send to a deleted account.

## Success Criteria

- A signed-in account with no businesses can open the menu, tap `Mis negocios`, land on `/owner`, and start registration with the designed empty-state CTA.
- Accounts with businesses see their list at `/owner` and never see the empty state.
- Only eligible accounts are selected by the sweep; a second run sends nothing; a failed send retries later; the email renders in both locales with the `/owner` link.
- All new and affected workspace tests, typecheck, Biome, `pnpm arch` and migration drift checks pass.

## Open Questions

- None blocking this slice. A second reminder, push reminders and a self-service preference center remain future work once metrics exist.
