# Spec: registration-draft — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-30), migrations pending apply.** The business registration draft is stored in D1 (`business_drafts`) and accessed through the protected `businessDrafts.get` / `businessDrafts.save` tRPC procedures. Migration `0027_curious_typhoid_mary.sql` adds the table, `0029_free_rachel_grey.sql` adds phone countries, structured weekly/special hours and delivery pricing/conditions, `0030_brown_ultimo.sql` adds plan selection (`plan_id`, `billing_period`), `0031_tiny_runaways.sql` adds the 24-hour service availability flags (`offers_emergency_24h`, `offers_24h_service`), `0032_sweet_obadiah_stane.sql` adds the flyer ownership flag (`flyer_owns_media`) and `0033_third_angel.sql` adds the catalog JSON (`catalog`); none have been applied to staging or production yet.

## Objective

Let an authenticated owner who leaves the business registration flow resume where they left off on any device. The draft keeps the classification (giro / subtype) and the business details already typed, is scoped to the session account, and never adds new visible UI to the approved designs. Success means a returning user sees their previous selections and fields prefilled, and the `/owner` empty-state CTA resumes the furthest valid step.

## Scope

- D1 table `business_drafts` keyed by `account_id` (one draft per account, `ON DELETE CASCADE` from `accounts`) with classification, details, 24-hour availability flags, plan selection, booleans, catalog JSON and `updated_at`; deletion of the account also purges the draft.
- Shared request validation for the draft (`contracts/business-draft.ts`) and server-side normalization (`model/business-draft.ts`) that drops incompatible classification values.
- Account-scoped protected tRPC procedures `businessDrafts.get` and `businessDrafts.save`; the account always comes from `ctx.user.accountId`, never the client.
- Client API functions (`@aqui-suena/api/client/business-draft`) and the shared `useBusinessRegistrationDraft` hook: waits for the authenticated session, loads the draft once, saves debounced latest snapshots in order, and swallows save failures without blocking the form.
- Category, subcategory and details screens emit `onDraftChange` values; routes hydrate initial values after the draft loads and save each change; details routes merge valid classification query parameters into the draft.
- `/owner` empty-state CTA loads the draft and resumes the deepest valid step via `businessRegistrationResumePath`.
- Deterministic back navigation between the registration forms through the shared header back control on every view (mobile, tablet and desktop): category → `/owner`, subcategory → category, details → subcategory for trades/professional services (preserving the category in the query) or category otherwise, with forward navigation through the existing Continue actions. The shared header renders the back control on every non-landing view.

Out of scope: local-storage drafts, multiple drafts per account, logo file persistence, draft clearing on publish (publish is not implemented yet), a visible draft/reset banner, and any visual deviation from the approved designs.

## Requirements

- **S1 — Database draft.** `business_drafts.account_id` is the primary key and references `accounts(id) ON DELETE CASCADE`. Rows store nullable classification fields, detail text columns, phone country codes (default `MX`), JSON `weekly_hours`/`special_hours`/`delivery_conditions`/`catalog`, delivery pricing (default `free`), delivery condition text, non-null `delivery`/`owns_media`/`offers_emergency_24h`/`offers_24h_service` booleans, nullable `plan_id`, non-null `billing_period` (default `annual`) and `updated_at`; the legacy free-text `hours` column stays unused for older rows. Re-saving upserts the same account row.
- **S2 — Defensive normalization.** Saving validates with Valibot (`category`/`subcategory` picklists, strings capped at 500 characters, booleans, country regex, weekly/special hour shapes, delivery picklists, the plan/billing-period picklists, the flyer ownership flag and the catalog schema) and normalizes: legacy custom values (`other`, `other-trade`, `other-professional`) and any `categoryOther`/`subcategoryOther` text are dropped to `null` so registration cannot persist user-created giros or subtypes, non-trade/professional categories drop `subcategory`, subtypes that do not belong to the category are dropped, and the 24-hour availability flags are kept only for their matching giro kind (`offersEmergency24h` for service giros, `offers24hService` for commerce giros, both `false` otherwise). Catalog normalization keeps only the section for the selected plan (`commerce` products; `trades` services/works/photos; `community`/unset empty), keeps works only outside `professional`, clears service description/modality for trade services, derives product template fields from the giro, trims text, deduplicates tag lists and enforces plan quotas. Stored rows with unknown category/subcategory/plan/billing-period values, malformed flyer flags, malformed catalog JSON/schema or malformed JSON columns raise `DataIntegrityError`; a missing stored billing period defaults to `annual` and a missing stored catalog maps to the empty catalog.
- **S3 — Account-scoped API.** `businessDrafts.get` returns the caller's draft or `null`; `businessDrafts.save` upserts only `ctx.user.accountId` and returns the saved draft with its plan, billing period, catalog and ISO `updatedAt`. Both procedures require authentication and reject invalid payloads with `BAD_REQUEST`.
- **S4 — Account deletion.** Deleting an account removes its draft before anonymization so personal registration data is not kept in the fiscal tombstone.
- **S5 — Client hook.** `useBusinessRegistrationDraft` waits while the session loads, fetches the draft once when authenticated (treating missing/failed loads as an empty draft), debounces saves (300 ms) and serializes them in order so the latest snapshot wins, flushes pending changes on unmount, swallows save errors, exposes `updatePlan` for the selected plan and billing period and `updateCatalog` for catalog sections, and never reads or writes when unauthenticated.
- **S6 — Screens and routes.** Category, subcategory and details screens accept `onDraftChange`, preserve their initial-value props and validation, and routes wait for the draft before rendering, pass stored values, save changes/submits, and merge valid classification query parameters on the details route. The details screen receives the effective giro category and renders the matching 24-hour emergency or 24-hour service checkbox (`SPEC-registration-availability.md`). Catalog routes and screens persist products, services, work entries and work-photo declarations per `SPEC-registration-catalog.md`.
- **S7 — Entry resume.** The `/owner` CTA loads the server draft and navigates with `businessRegistrationResumePath`: category when empty or holding a legacy custom category, subcategory when the subtype is missing or legacy custom, details when the classification is complete but details are incomplete, plan when classification and details are complete; a failed load falls back to `/owner/register`.
- **S8 — Accessible capture details.** The details step keeps fitted labels and accessible controls while adding the phone country floating picker, masked phone/WhatsApp inputs, sanitized business name, multi-range weekly schedule, multi-range special dates with locale-formatted date/time inputs (canonical storage), the delivery question and its pricing/conditions sub-form; all copy ships in es/en.
- **S9 — Navigation between forms.** The shared header shows the back control on every view except the landing page (`pathname !== "/"`) across mobile, tablet and desktop. Back follows `businessRegistrationBackPath` (category → `/owner`, subcategory → `/owner/register`, details → the matching subcategory step for trades/professional or `/owner/register` otherwise, plan → details with the classification params when present or `/owner/register/details`, plan/compare → plan) instead of history, so users can move between forms even after a resume or direct link; on non-registration views it falls back to browser/stack history or home. Continue actions keep moving forward with the saved draft, and details Continue navigates to `/owner/register/plan`.
- **S10 — Gated step tabs and forward gating.** The top step area renders accessible tabs for every design step: category (Giro), subcategory (Oficio/Asesoría, only when the category is trades/professional), details (Tu negocio), plan (Plan), flyer (Flyer), a dynamic catalog tab (Productos / Servicios / Asesoría, shown only when a paid plan, Comercios & Catálogo or Oficios & Servicios, is selected), a flag-gated Spot tab between the catalog and publish when a paid plan is selected and `spotsUpload` is enabled (`SPEC-radio-spots.md`), and the final publish tab (Publicar). Every later tab depends on the previous step being complete, so users can only advance one completed step at a time. Community and drafts without a selected plan do not show the catalog tab. Tabs only navigate when enabled: category is always available and completed once a valid category is selected; subcategory (trades/professional only) is enabled once the category is complete and marked completed when `businessRegistrationClassificationComplete` passes; details is enabled only when the classification is complete and marked completed once `validateBusinessDetails` passes; plan is enabled once classification and details are complete, targets `/owner/register/plan` and is marked completed once a plan is selected; flyer is enabled once classification, details and plan are complete, targets `/owner/register/flyer`, is marked current on the flyer step, and is marked completed once the saved draft carries the flyer ownership declaration (`flyer.ownsMedia`) (`SPEC-registration-flyer.md`); the catalog tab is enabled only after the flyer step is completed and is marked completed once the catalog has at least one product (Comercios & Catálogo), one service (Asesoría/Profesional) or one service or work entry (Oficios) (`SPEC-registration-catalog.md`); the Spot tab is enabled only after the catalog is completed; and the publish tab is enabled once the previous required step is complete (Flyer for Community; Catalog for paid plans, with Spot remaining optional) and targets `/owner/register/publish` (`SPEC-registration-publish.md`). Disabled tabs expose `aria-disabled` and do nothing on press; completed tabs show their completed state. Forward Continue actions still validate each form, and direct visits to an incomplete step redirect to the first incomplete form (`subcategory` without a valid category → category; `details` without a complete classification, `plan` without complete classification/details, `flyer` without a selected plan, catalog routes without a completed flyer or with plan-kind mismatch → `businessRegistrationResumePath` or the matching catalog root, spot routes without a completed flyer or catalog → `businessRegistrationResumePath` or the matching catalog root, and publish/payment/published routes through their guards in `SPEC-registration-publish.md`), so users cannot skip an unfinished form by URL or tab.
- **S11 — No blank between forms.** The hook keeps the loaded draft in a module-level session cache keyed by authenticated account, reuses it on route remounts (tab/Continue/back navigation), keeps the debounced save queue shared across routes so older saves can never overwrite newer state, and only refetches on a cold start or account change. Switching between forms renders immediately with the cached draft while still loading fresh data once per session.

## Tech Stack

TypeScript strict, Drizzle + SQLite/D1, Valibot contracts, tRPC + Hono Worker API, TanStack Query/client fetch, React + Tamagui shared UI, Next.js App Router web, Expo Router native, Vitest + Testing Library.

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
packages/db/src/schema/directory.ts                             business_drafts table
packages/db/migrations/0027_curious_typhoid_mary.sql            initial business_drafts migration
packages/db/migrations/0029_free_rachel_grey.sql                 phone countries, schedules, special hours and delivery options
packages/db/migrations/0030_brown_ultimo.sql                     plan selection columns (plan_id, billing_period)
packages/db/migrations/0031_tiny_runaways.sql                   24-hour availability columns (offers_emergency_24h, offers_24h_service)
packages/db/migrations/0032_sweet_obadiah_stane.sql             flyer ownership flag
packages/db/migrations/0033_third_angel.sql                     catalog JSON column
packages/api/src/domain/directory/contracts/business-catalog.ts catalog schemas and types
packages/api/src/domain/directory/contracts/business-draft.ts   request validation schema
packages/api/src/domain/directory/model/business-draft.ts       types, catalog normalization and repository port
packages/api/src/infrastructure/directory/d1-business-draft-repository.ts
packages/api/src/infrastructure/memory/directory/in-memory-business-draft-repository.ts
packages/api/src/server/routers/directory/business-drafts.ts    businessDrafts.get / save
packages/api/src/client/business-draft.ts                       client fetch/save functions
packages/ui/src/business-registration/draft.ts                  pure form helpers and resume model
packages/ui/src/business-registration/routes.ts                 resume and back navigation helpers
packages/ui/src/business-registration/step-navigation.ts        completion checks, gated step tabs and targets
packages/ui/src/business-registration/business-registration-layout.tsx  top step tabs / progress UI
packages/ui/src/player-landing/components/landing-header.tsx    shared header back control
apps/web/app/app-chrome.tsx                                     web registration back navigation
apps/mobile/components/app-header.tsx                           native registration back navigation
packages/ui/src/business-registration/use-business-registration-draft.ts  server-backed hook
packages/ui/src/business-registration/plan.ts                    plan selection model and recommendation
apps/web/app/owner/register/**/page.tsx                         web route hydration (including plan)
apps/mobile/app/owner/register/**/*.tsx                         native route hydration (including plan)
```

## Code Style

Keep the domain independent from transport and UI: the tRPC router depends on a small repository port and the normalization helper; D1 and in-memory repositories implement that port; the UI hook only talks to the client subpath.

```ts
export interface BusinessDraftRepository {
  getByAccount(accountId: string): Promise<BusinessDraft | null>;
  save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft>;
  deleteByAccount(accountId: string): Promise<void>;
}
```

## Testing Strategy

- API tests: normalization rules including catalog plan/giro/template rules and quotas, plan/catalog contract validation, router authentication/account scoping/serialization, D1 repository fake and real-SQLite round trips/upsert/delete, invalid stored plan/billing/catalog values, account deletion purge, client fetch/save validation and migration drift.
- UI tests: pure draft helpers/resume path, catalog model/validation/tab gating, availability normalization per giro kind, plan model, hook loading/debounce/queue/catalog updates/unmount flush/error swallowing/unauthenticated behavior, screen `onDraftChange`, plan selection and compare dialog, product/services/trade screens, and initial hydration in the grouped business-registration file.
- Web/mobile route tests cover draft hydration through the API, save persistence, details classification merge, details-to-plan navigation, plan route hydration/persistence/guards, `/owner` CTA resume paths and failure fallback.
- Existing API/UI/web/mobile/db suites, typecheck, Biome, architecture, singleton and web build checks remain green.

## Boundaries

- Always: scope the draft to `ctx.user.accountId`; normalize incompatible classification values; clear the draft on account deletion; debounce/serialize client saves; keep approved screen visuals unchanged; run focused tests, typecheck, Biome and architecture checks.
- Ask first: server draft versioning/history, multiple drafts per account, a visible reset/continue banner, clearing drafts on publish.
- Never: expose another account's draft, accept an `accountId` from the client, trust unvalidated payloads, or block the form when a draft save fails.

## Success Criteria

- Returning to `/owner/register` or its sub-steps loads the saved server draft and prefills the screens, including the 24-hour availability answers on the details step and the selected plan and billing period on the plan step.
- `/owner` CTA resumes the next incomplete step from the server draft and falls back cleanly when the load fails.
- Saving conflicting values never stores an inconsistent classification or invalid plan; deleting an account removes its draft.
- All tests, typecheck, Biome, architecture, singleton, migration drift and web build checks pass.

## Open Questions

- Clearing the draft after the real business publish is wired remains for that future slice.
