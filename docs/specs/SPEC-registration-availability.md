# Spec: registration-availability — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-30), migration pending apply.** Captures 24-hour service availability in the business details step of registration, with wording that depends on the selected giro, and persists the flags in the account-scoped registration draft. Migration `0031_tiny_runaways.sql` adds `offers_emergency_24h` and `offers_24h_service` to `business_drafts` and is not applied to staging or production yet. Both checkboxes are a product addition not present in the approved design screens; they reuse the registration checkbox language and await design ratification.

## Objective

Let a business declare whether it offers 24-hour service while completing the existing "Tu negocio" form, without adding a separate business-type pre-step: service giros ask about 24-hour emergency services and commerce giros ask about 24-hour service. Success means the details screen shows the matching question for the selected giro, the answer persists in the account draft, incompatible answers are cleared when the giro changes, and the existing registration flow, guards and category-based plan suggestion stay unchanged.

## Scope

- Shared category-kind helper in the directory categories contract: commerce giros (`food`, `auto-parts`, `hardware`, `computing`, `clothing`), service giros (`trades`, `professional`, `health`, `beauty`), and unknown (`other`) with no kind.
- `BusinessDetailsScreen` receives the effective giro `category` and shows:
  - service giros: `¿Ofreces servicios de emergencia las 24 Horas?` / `Do you offer 24-hour emergency services?` bound to `offersEmergency24h`;
  - commerce giros: `¿Ofreces servicio las 24 Horas?` / `Do you offer 24-hour service?` bound to `offers24hService`;
  - `other` or unset: neither checkbox.
- Draft persistence of `offersEmergency24h` and `offers24hService` through the Valibot contract, domain normalization, Drizzle schema/migration, D1 and in-memory repositories, tRPC serialization and the client hook.
- Draft normalization keeps `offersEmergency24h` only for service giros and `offers24hService` only for commerce giros; changing the giro clears the flag that no longer applies.
- Web and mobile details routes pass the effective classification category to the shared screen; the registration flow remains the giro → subcategory → details → plan wizard at `/owner/register`, `/owner/register/subcategory`, `/owner/register/details` and `/owner/register/plan` with its existing back/resume behavior.

Out of scope: the removed business-type pre-step, rendering public 24-hour or emergency badges from stored data, persisting these flags to `businesses` or `businesses.create` (registration submission is not wired yet), editing them after publishing, and changes to `docs/designs`.

## Requirements

- **S1 — Category kind.** `businessCategoryKind(category)` returns `commerce`, `services` or `null` from the shared category taxonomy; `recommendedBusinessPlan` reuses the same classification for its giro-based plan suggestion.
- **S2 — Details screen questions.** `BusinessDetailsScreen` accepts an optional `category`; for `services` it renders `business-emergency-24h` with the emergency question, for `commerce` it renders `business-24h-service` with the 24-hour service question, and for `other`/unset it renders neither. Each checkbox toggles its field, emits the updated details draft and submits the flag only for the matching category kind.
- **S3 — Draft persistence.** `business_drafts` adds non-null `offers_emergency_24h` and `offers_24h_service` booleans defaulting to `false`. The API contract validates both booleans, normalization forces each flag to `false` unless the stored category has the matching kind, D1 and the in-memory repository round-trip both values, and the client validates them. The hook persists them through the existing debounced ordered save queue.
- **S4 — No business-type pre-step.** There is no `/owner/register/type` route, business-type field, screen or i18n copy; `/owner` and restart/resume paths open `/owner/register` (giro) as before, and back navigation returns giro → `/owner`.
- **S5 — Documentation and verification.** Add this spec, update the draft and owner-portal specs and README; keep focused suites, typecheck, Biome, architecture, singletons, migration drift and web build measurements green.

## Tech Stack

TypeScript strict, Drizzle + SQLite/D1, Valibot contracts, tRPC + Hono Worker API, React + Tamagui shared UI, Next.js App Router web, Expo Router native, Vitest + Testing Library.

## Commands

```
UI tests:         pnpm --filter @aqui-suena/ui test
Web tests:        pnpm --filter web test
Mobile tests:     pnpm --filter mobile test
API tests:        pnpm --filter @aqui-suena/api test
DB tests:         pnpm --filter @aqui-suena/db test
Typecheck:        pnpm -r typecheck
Lint:             pnpm exec biome check .
Architecture:     pnpm arch
Migration:        pnpm --filter @aqui-suena/db db:generate
Web build:        pnpm --filter web build
```

## Project Structure

```
packages/api/src/domain/directory/contracts/categories.ts          category taxonomy and businessCategoryKind
packages/api/src/domain/directory/contracts/business-draft.ts      draft contract with the two 24-hour flags
packages/api/src/domain/directory/model/business-draft.ts          draft types and normalization
packages/db/src/schema/directory.ts                                offers_emergency_24h / offers_24h_service columns
packages/db/migrations/0031_tiny_runaways.sql                      migration
packages/ui/src/business-registration/business-details-screen.tsx  category-aware 24-hour checkboxes
packages/ui/src/business-registration/draft.ts                     availability normalization on giro changes
packages/ui/src/business-registration/plan.ts                      giro-based plan suggestion using the category kind
packages/ui/src/i18n/locales.ts                                    es/en 24-hour question copy
apps/web/app/owner/register/details/page.tsx                       web details route passes the category
apps/mobile/app/owner/register/details.tsx                         native details route passes the category
```

## Code Style

Keep the category kind and normalization pure; the details screen receives the category and emits draft patches; routes pass the effective classification category.

```ts
const kind = businessCategoryKind(category);
const details = updateBusinessDetails(draft, { offersEmergency24h: true });
```

## Testing Strategy

- UI: validation helpers, draft normalization per giro kind and category changes, details screen question visibility/toggles/submission for service, commerce and other categories, i18n copy.
- API: contract/model normalization, router persistence/normalization, D1 fake and real-SQLite round trips, client fetch/save validation.
- DB: column nullability and defaults.
- Web/mobile: details route passes the category and persists changes; existing registration route/owner tests stay green.

## Boundaries

- Always: clear flags that do not match the current giro kind; persist through the account-scoped draft; keep copy in es/en; preserve the existing registration wizard and back/resume behavior.
- Ask first: adding these flags to `businesses` or the submission contract, rendering public badges from them, adding checkbox questions for the `other` giro, changing approved designs.
- Never: reintroduce the removed business-type pre-step, allow both incompatible flags for one category, expose another account's draft, or rewrite `docs/designs` to match implementation.

## Success Criteria

- The registration flow starts at `/owner/register` (giro) with no business-type step.
- "Tu negocio" asks the emergency question for service giros, the 24-hour service question for commerce giros, and neither otherwise.
- Both answers survive reloads in the account draft; changing the giro clears the flag that no longer applies.
- Existing and new suites, typecheck, Biome, architecture, singleton, migration drift and web build checks pass.

## Open Questions

- Both checkboxes are not part of the approved detail form design; design ownership must ratify placement and copy.
- Persisting the flags to `businesses` and rendering public 24-hour/emergency badges remains for the submission/publishing slice.
