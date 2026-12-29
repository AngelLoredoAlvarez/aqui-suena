# Feature: business registration draft persistence

Objective: persist the business registration classification and details in the database, scoped to the authenticated account, so an abandoned registration resumes with its values and the next incomplete step on any device. Branch `feature/business-registration-draft`; commits only on explicit instruction. Spec: `docs/specs/SPEC-registration-draft.md`.

## Specs

- S1 — `business_drafts` D1 table keyed by account with classification/details booleans and `updated_at`.
- S2 — Contract validation and server normalization that drops incompatible values.
- S3 — Protected account-scoped `businessDrafts.get` / `businessDrafts.save` tRPC procedures.
- S4 — Account deletion removes the draft.
- S5 — Server-backed `useBusinessRegistrationDraft` hook with debounced, ordered saves and swallowed failures.
- S6 — Screens emit `onDraftChange`; routes hydrate/save and details merges query classification.
- S7 — `/owner` CTA resumes the furthest valid step from the server draft.
- S8 — No visible design changes; docs and verification.
- S9 — Deterministic back navigation between registration forms from the shared header plus forward Continue navigation.
- S10 — Gated clickable top tabs for completed forms, blocked details until the classification is complete, future Plan/Publicar tabs disabled, and direct-route guards redirecting incomplete steps.
- S11 — Session cache for the loaded draft so switching tabs/forms never flashes an empty screen, with shared save ordering.

## Tasks

- T1 — Drizzle `business_drafts` schema and generated migration. Route: inline. Status: done (generated, not applied remotely). Covers S1.
- T2 — API contract/model normalization, D1/in-memory repositories, account-scoped `businessDrafts` router and composition. Route: inline. Status: done. Covers S1–S3.
- T3 — Account deletion purges the draft; unit coverage. Route: inline. Status: done. Covers S4.
- T4 — API client fetch/save functions and server-backed `useBusinessRegistrationDraft` hook with debounce/queue/unmount flush; tests. Route: inline. Status: done. Covers S5.
- T5 — Screens emit `onDraftChange`; web/mobile routes hydrate/save and merge details classification; `/owner` CTA resumes from the server draft; tests. Route: inline. Status: done. Covers S6, S7.
- T6 — Docs, README, SPEC-owner-portal and full verification. Route: inline. Status: done. Covers S8.
- T7 — Navigation between the registration forms: `businessRegistrationBackPath`, shared-header back on tablet/web registration routes, deterministic back targets in web/mobile shells, and tests. Route: inline. Status: done. Covers S9.
- T8 — Gated top step tabs and forward/direct-route guards: `businessRegistrationStepTabs`, completion helpers, interactive tabs in `BusinessScreenLayout`, details/subcategory route redirects and screen/route tests. Route: inline. Status: done. Covers S10.
- T9 — Keep the full step tab set (including disabled Plan/Publicar) and add the session draft cache/shared save queue so switching forms renders immediately without a blank frame. Route: inline. Status: done. Covers S10, S11.

## Log

- L1 — Local device drafts were rejected in favor of database persistence scoped to the authenticated account.
- L2 — One draft per account (`business_drafts.account_id` primary key, FK cascade) with account deletion explicitly clearing it because accounts survive as fiscal tombstones.
- L3 — No new visible controls: resume works through prefilled screens and the existing `/owner` CTA.
- L4 — Verification: API 306 files / 3113 tests, UI 100 files / 1009 tests, web 10 files / 57 tests, mobile 22 files / 166 tests, db 12 files / 92 tests; typecheck across API/UI/web/mobile/db, Biome, `pnpm arch`, `check:singletons` and `db:generate` drift check green; web build rerun after the server-backed refactor. Migration `0027_curious_typhoid_mary.sql` still needs `wrangler d1 migrations apply` per environment before deploy.
- L5 — Added deterministic navigation between registration forms through the shared header back control (category → `/owner`, subcategory → category, details → matching subcategory or category) on mobile/tablet/web; Continue keeps moving forward with the saved draft.
- L6 — Added gated top step tabs (category / conditional subcategory / details) with `aria-disabled` future forms, completed state, details locked until the classification is complete, and direct-route guards for subcategory and details so unfinished forms cannot be skipped.
- L7 — Final verification after the gated tabs change: UI 100 files / 1009 tests, web 10 files / 57 tests, mobile 22 files / 166 tests; mobile coverage 99.77% statements / 98.5% branches / 98.2% functions / 99.77% lines (above thresholds); typecheck, Biome, `pnpm arch`, `check:singletons` and web build green.
- L8 — Restored the future Plan/Publicar tabs as disabled steps and cached the loaded draft per authenticated account in the hook module (with a shared ordered save queue), so switching between forms reuses the draft immediately instead of mounting into a blank loading state; cache reloads on cold start or account change.
