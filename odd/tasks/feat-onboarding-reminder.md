# Feature: onboarding reminder (in-product empty state + one email)

Objective: remind confirmed accounts without a business through the designed `/owner` empty state and a single localized email 48 hours after account creation. Branch `feature/onboarding-reminder`; commits only on explicit instruction. Spec: `docs/specs/SPEC-onboarding-reminder.md`.

## Specs

- S1 — Signed-in `/owner` empty state (`MiNegocioVacio`, design 5.1) with CTA to `/owner/register` and sign-out.
- S2 — Accounts with businesses see the minimal `Mis negocios` list at `/owner`.
- S3 — Loading, error/retry and unauthenticated redirect states.
- S4 — `Mis negocios` menu entry navigates to `/owner` on web and mobile.
- S5 — `onboarding-reminder` email template in `es-MX` and `en` with `/owner` CTA.
- S6 — Reminder eligibility: not deleted, created at least 48 hours ago, no reminder sent, no businesses; bounded and oldest first.
- S7 — One reminder per account; timestamp written after successful send; failures retry and never abort the batch.
- S8 — Account locale and `/owner` email-link configuration.
- S9 — `runOnboardingReminders` in the existing scheduled handler with guards and logging.
- S10 — es/en copy, accessibility and docs/tests.

## Tasks

- T1 — Owner API client query (`businesses.listMine` wrapper and schema) plus shared `/owner` screen with empty, list, loading and error states and es/en copy. Route: inline. Status: done. Covers S1–S3, S10.
- T2 — Web `/owner` and mobile `/owner` routes, unauthenticated redirect to `/login`, route tests. Route: inline. Status: done. Covers S1–S3.
- T3 — Wire `onMyBusinesses` through `createMenuAuthActions` / `useMenuAuthActions` and all six menu entry points to `/owner`; update shell tests. Route: inline. Status: done. Covers S4.
- T4 — Add `onboarding-reminder` template to the email catalog + es/en copy + `AccountNotifier.onboardingReminder`; point owner portal email links to `/owner`. Route: inline. Status: done. Covers S5, S8.
- T5 — Drizzle schema column `account_preferences.onboarding_reminder_sent_at`, generated migration, D1 repository for candidates and `markSent`. Route: inline. Status: done (migration generated, not applied remotely). Covers S6, S7.
- T6 — `ProcessOnboardingReminders` use case and in-memory/D1 tests (eligibility, locale, batch, retry, dedupe). Route: inline. Status: done. Covers S6–S8.
- T7 — `runOnboardingReminders` scheduled job and worker wiring; tests for configured/unconfigured and per-account errors. Route: inline. Status: done. Covers S9.
- T8 — README/spec status sync and full verification (UI/web/mobile/api tests, typecheck, Biome, arch, migration drift). Route: inline. Status: done (migration apply remains an environment step). Covers S10.

## Log

- L1 — Spec written from the agreed direction: no landing modals, designed empty state as the primary reminder, one transactional email at 48 hours, no push/WhatsApp/SMS and no drip sequence in this slice.
- L2 — Task order starts with the in-product state and menu wiring so the email CTA has a real destination before the first message can be sent.
- L3 — Verification: API 303 files / 3097 tests, UI 98 files / 978 tests, web 10 files / 54 tests, mobile 22 files / 157 tests, db 12 files / 92 tests; typecheck, Biome, `pnpm arch` and `check:singletons` green. Migration `0026_violet_violations.sql` adds `account_preferences.onboarding_reminder_sent_at`; it still needs `wrangler d1 migrations apply` per environment before deploy.
- L4 — Web `/owner` must not bounce authenticated users to login while the browser auth client loads: `AuthSessionProvider` accepts `initializing`, web `Providers` tracks client readiness and eagerly loads the auth client under `/owner`, and a provider test covers the loading-to-unauthenticated transition.
