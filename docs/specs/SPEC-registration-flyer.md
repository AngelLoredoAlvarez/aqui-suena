# Spec: registration-flyer — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-30), uncommitted.** Flyer capture form shared by every plan. Product/service capture ships in `SPEC-registration-catalog.md`; the publish acceptance and payment flow ship in `SPEC-registration-publish.md`.

## Objective

Let an authenticated owner capture the business flyer after choosing a plan. Every plan (`community`, `trades`, `commerce`) requires the flyer. Success means the shared flyer form renders the approved designs for mobile, tablet and web, validates the selected flyer image and ownership declaration, persists its declaration in the account-scoped registration draft, and integrates with the step tabs, back control, resume path and guards on both web and mobile without changing the approved visual language.

## Scope

- Shared `BusinessFlyerScreen` with the designed heading, progress/step label, vertical preview picker and change action, format hint, ownership declaration, legal links and primary action for every view variant, in its own `Flyer` step tab.
- Local flyer image pick/replace/preview through the existing registration image picker contract (`BusinessMediaPicker`); image persistence to R2 stays pending until media upload wiring with business submission.
- Account-scoped draft extension `flyer.ownsMedia` through Drizzle migration, Valibot contract, domain normalization, D1/in-memory repositories, tRPC serialization, client fetch/save and the `useBusinessRegistrationDraft` hook.
- Dedicated `Flyer` step tab enabled once a plan is selected and targeting the flyer route; selecting a plan persists the selection and navigates directly to the flyer route; the `Publicar` tab unlocks after the flyer for Community and after the matching catalog/spot steps for paid plans, targeting `/owner/register/publish` (`SPEC-registration-publish.md`); back path flyer → plan; resume path advances to flyer once classification, details and plan are complete; direct visits without a valid preceding flow redirect through `businessRegistrationResumePath`.
- Web and mobile routes at `/owner/register/flyer`.
- es/en copy for every new label, hint and validation message, with fitted text sizing.
- Documentation and verification updates.

Out of scope: the "Antes de publicar" acceptance screen, publishing to `businesses.create`, R2 media persistence, checkout/payment, audio spots, and changes to approved prices or plan limits. Product/service capture is covered by `SPEC-registration-catalog.md`.

## Requirements

- **S1 — Flyer screen.** Shared `BusinessFlyerScreen` renders the "Tu flyer" heading, step progress bar/step label `Paso 4 de 4 · Flyer`, intro copy, vertical preview area (480 px tall on mobile and web mobile, 420 px tablet, 560 px web), "Cambiar imagen" action, vertical-format hint, ownership declaration checkbox, terms/privacy link text and "Guardar flyer" action for mobile, tablet and web variants. The layout follows the designs: preview above the details on mobile and preview beside the details on tablet/web, with a dashed empty placeholder when no flyer is selected.
- **S2 — Flyer capture and validation.** The screen receives `onPickFlyer`; picking returns a local preview selection and fills the preview area; replacing keeps the latest selection. On submit the form requires a selected flyer and the ownership declaration; missing values show localized errors next to the relevant control and block submission. A picker failure shows the existing localized media error. On success the screen emits the ownership declaration and selected flyer to `onSubmit` and emits declaration changes through `onDraftChange`.
- **S3 — Draft persistence.** `business_drafts` gains a non-null `flyer_owns_media` boolean column defaulting to `false` through a generated migration. The draft contract, model types, normalization, D1/in-memory repositories, router serialization, client payload/response validation and `useBusinessRegistrationDraft` become shape `{ classification, details, plan, flyer: { ownsMedia }, updatedAt }`; the hook exposes `updateFlyer`, includes the flyer section in the ordered debounced save queue and session cache, and mapping rejects malformed stored values as `DataIntegrityError`.
- **S4 — Step tabs, plan navigation, routes and resume.** `businessRegistrationStepTabs` inserts a dedicated `Flyer` tab between `Plan` and the catalog/publish tabs: `Flyer` is enabled only when classification, details and a selected plan are complete, targets `/owner/register/flyer`, marks itself current when `activeStep === "flyer"` and marks itself completed once the persisted flyer ownership declaration is saved (`flyer.ownsMedia`); the catalog and spot tabs stay disabled until the flyer step is completed, and `Publicar` unlocks once the flyer is completed for Community (`SPEC-registration-publish.md`). Selecting a plan and billing period persists the selection and navigates directly to `/owner/register/flyer` on web and mobile. Saving the flyer advances paid plans to the matching catalog route (`SPEC-registration-catalog.md`) and Community to the publish route; no dead route is created. `businessRegistrationBackPath` maps `/owner/register/flyer` to `/owner/register/plan`. `businessRegistrationResumePath` accepts the saved plan and returns `/owner/register/flyer` once classification, details and plan selection are complete (otherwise existing behavior), so after a reload the owner selects the local flyer preview again. `/owner` passes the saved plan when resuming. Web and mobile `/owner/register/flyer` routes hydrate `flyer.ownsMedia`, persist changes/submits through `updateFlyer`, pass the platform media picker, redirect invalid direct visits through `businessRegistrationResumePath`, and wire tab selection.
- **S5 — Copy and accessibility.** All new copy ships in es/en (no hardcoded strings), every label uses the shared fitted text/label components, the preview control is keyboard accessible via the button/placeholder, the checkbox exposes `role="checkbox"` with checked state and error, and legal links expose link roles.
- **S6 — Documentation and verification.** Update `SPEC-registration-draft.md`, `SPEC-registration-plan.md`, `SPEC-owner-portal.md` and `README.md`; record static-export and landing bundle measurements in `CONSTRAINTS.md`; focused and full suites, typecheck, Biome, architecture, singletons, migration drift, web build and Playwright e2e stay green.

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
Singletons:       pnpm check:singletons
Migration:        pnpm --filter @aqui-suena/db db:generate
Web build:        STATIC_EXPORT=1 pnpm --filter web build
E2E:              pnpm --filter web test:e2e
```

## Project Structure

```
packages/ui/src/business-registration/business-flyer-screen.tsx          flyer capture screen
packages/ui/src/business-registration/rules/business-flyer-validation.ts flyer validation
packages/ui/src/business-registration/media.ts                          flyer layout/kind
packages/ui/src/business-registration/business-media-input.tsx          shared image preview
packages/ui/src/business-registration/step-navigation.ts                flyer tab gating
packages/ui/src/business-registration/routes.ts                         flyer route, back and resume paths
packages/ui/src/business-registration/draft.ts                          flyer draft state and updateFlyer
packages/ui/src/business-registration/use-business-registration-draft.ts  updateFlyer and persistence
packages/ui/src/i18n/locales.ts                                         es/en flyer copy
packages/ui/src/business-registration/types.ts                          flyer draft type
packages/db/src/schema/directory.ts                                     flyer_owns_media column
packages/db/migrations/0032_*.sql                                       generated migration
packages/api/src/domain/directory/contracts/business-draft.ts           flyer draft schema
packages/api/src/domain/directory/model/business-draft.ts               flyer draft types and normalization
packages/api/src/infrastructure/directory/d1-business-draft-repository.ts
packages/api/src/infrastructure/memory/directory/in-memory-business-draft-repository.ts
packages/api/src/server/routers/directory/business-drafts.ts            ./serialize flyer
packages/api/src/client/business-draft.ts                               flyer payload/validation
apps/web/app/owner/register/flyer/page.tsx                              web flyer route
apps/mobile/app/owner/register/flyer.tsx                                native flyer route
docs/specs/SPEC-registration-flyer.md                                   this spec
```

## Code Style

Keep routing, validation and media layout pure; screens receive initial values and emit changes/submissions; routes own persistence and navigation; the draft hook only talks to the client subpath and reuses the existing media input and permission block components.

```ts
const errors = validateBusinessFlyer({ hasFlyer: preview !== null, ownsMedia: value.ownsMedia });
const next = updateBusinessFlyer(draft, { ownsMedia: patch.ownsMedia });
```

## Testing Strategy

- UI: pure validation unit tests, media layout tests for the flyer kind, grouped `BusinessFlyerScreen` tests in `business-registration.test.tsx` (render copy/controls per variant, picker preview/replace, picker error, missing flyer/ownership errors, submission payload, tab/step current state, legal links), step navigation/tab/back/resume tests and i18n parity.
- API: contract validation/normalization of `flyer`, router serialization, D1 repository mapping/upsert/round-trip/malformed or invalid stored value, in-memory repository, client fetch/save validation and account deletion purge.
- DB: schema column nullability/default checks and migration drift.
- Web/mobile: flyer route hydration/persistence, media picker wiring, invalid direct-route redirect, tab navigation and `/owner` resume to flyer when the plan is selected.
- Full checks: `pnpm test`, coverage thresholds, `pnpm -r typecheck`, Biome, `pnpm arch`, `pnpm check:singletons`, migration drift, web build/static export measurement and Playwright e2e.

## Boundaries

- Always: validate with Valibot; persist only declared/typed draft fields; capture every error case with a test before implementing; keep copy in es/en; scope drafts to the authenticated account; reuse existing media-picker, permission-block, layout, checkbox and route helpers; keep approved visuals unchanged; document measurements.
- Ask first: visible UI additions beyond the designs, uploading the flyer to R2 before business submission exists, adding plan/quota changes, and any destination after "Guardar flyer".
- Never: accept arbitrary values from storage, expose another account's draft, commit without explicit instruction, apply migrations remotely, or add suppression comments, stubs, TODOs or skipped tests.

## Success Criteria

- After selecting a plan the owner lands directly on `/owner/register/flyer`; the `Flyer` tab opens it once the plan is selected and the `Publicar` tab stays the final placeholder for the later acceptance screen; the flyer screen renders the designed copy and controls for every view variant with local preview/replace and ownership validation.
- The ownership declaration round-trips through the account draft (API, D1, client, hook) and survives reload; malformed stored values raise `DataIntegrityError`.
- Back returns to the plan step; `/owner` resumes at the flyer stage when classification, details and plan are complete; invalid direct visits redirect to the first incomplete step.
- Focused and full tests, coverage, typecheck, Biome, architecture, singletons, migration drift, web build measurement and Playwright e2e pass.

## Open Questions

- Flyer image persistence to R2 and business submission remain for the submission/publishing slice; the current form keeps the selected preview local to the route session like the existing logo/cover pickers.
