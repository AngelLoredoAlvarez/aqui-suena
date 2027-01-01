# Spec: registration-plan — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-30), uncommitted.** Adds step 3 of the business registration flow (account plan selection) on web, tablet and mobile, backed by the existing account-scoped registration draft. Migration `0030_brown_ultimo.sql` adds `plan_id` and `billing_period` to `business_drafts` and is not applied to staging or production yet. The follow-up flyer capture step ships in `SPEC-registration-flyer.md`, the product/service catalog in `SPEC-registration-catalog.md`; the publish acceptance screen and payment flow ship in `SPEC-registration-publish.md`.

## Objective

Let an authenticated owner choose the account plan after completing the business details, so the registration flow records the intended plan and billing period and can branch into the plan-specific step 4 later. Success means the plan step renders the three designed plan cards with the category-based recommendation, lets the owner compare plans and switch billing period, persists the selection in the account draft, and integrates with the step tabs, back control, resume path and details Continue action without changing the approved designs.

## Scope

- Shared plan presentation model backed by the default plan catalog (`DEFAULT_PLAN_CATALOG`) for prices and limits, plus es/en copy for card descriptions, feature lists and the comparison table.
- Category-based recommended plan: product/catalog giros (`food`, `auto-parts`, `hardware`, `computing`, `clothing`) recommend Comercios & Catálogo; service giros (`trades`, `professional`, `health`, `beauty`) recommend Oficios & Servicios; `other` or unset recommends Comunidad.
- Shared `BusinessPlanScreen` with the heading, accessible monthly/annual billing selector (annual by default), three plan cards with recommended badge, feature checklists and CTAs, legal note and compare-plans trigger.
- Compare-plans presentation: on every view (mobile, web mobile, tablet, web tablet and web desktop) the trigger navigates to the dedicated `/owner/register/plan/compare` route rendering the shared comparison screen with the grouped comparison table (usage and capacity, features, visibility, support, statistics, billing). No modal is used.
- Draft persistence of `planId` (nullable) and `billingPeriod` (`monthly` | `annual`, default `annual`) through Drizzle migration, Valibot contract, domain normalization, D1/in-memory repositories, tRPC serialization, client fetch/save and the registration hook (`updatePlan`).
- Web and mobile routes at `/owner/register/plan` and `/owner/register/plan/compare`; plan tab enabled when details are valid; details Continue moves to plan; both plan routes guard incomplete drafts; back control returns from plan to details and from compare to plan; `/owner` resume path advances to plan when details are complete.

Out of scope: checkout/payment (Conekta), applying migrations remotely, changing prices or plan limits, clearing the draft on publish, and the web-only terms acceptance layout from screen 5.7 (`WebRegistro`). Flyer, catalog and publish live in their own specs.

## Requirements

- **S1 — Plan presentation.** Prices, annual/monthly amounts and numeric limits come from the shared plan catalog projection (`@aqui-suena/api/client/plans`); plan names, audiences, feature lines and comparison labels/values come from the es/en dictionaries. The billing period defaults to annual. The monthly state shows the monthly price with `/mes` (`/month`) and omits the annual savings line.
- **S2 — Plan screen.** `BusinessPlanScreen` renders the heading, billing-period group with pressed state, three plan cards (name, audience, price, period, savings/VAT/legal details, feature checklist, recommended badge on the matching plan, CTA), pricing note and compare trigger. Choosing a plan emits `{ planId, billingPeriod }`; changing the billing period emits the new period and updates displayed prices. On every view variant the compare trigger invokes `onCompare` (navigation to the dedicated route).
- **S3 — Compare plans.** `BusinessComparePlansScreen` renders the heading and the shared grouped comparison table for the dedicated route, guarded by `businessRegistrationPlanAvailable`; all text uses fitted sizing and the table scrolls with the page on every view variant.
- **S4 — Draft persistence.** `business_drafts` stores nullable `plan_id` and non-null `billing_period` defaulting to `annual`. The API contract accepts only known plan ids and billing periods, rejects invalid payloads with `BAD_REQUEST`, normalizes and round-trips the plan in D1 and in-memory repositories, raises `DataIntegrityError` for corrupted stored plan/billing values, serializes it from `businessDrafts.get`/`save`, and the client validates it. The hook exposes `updatePlan`, keeps it in the session cache and persists it with the existing debounced ordered save queue.
- **S5 — Navigation and routes.** `/owner/register/plan` and `/owner/register/plan/compare` exist on web and mobile; the plan route renders the shared plan screen for complete classification and details, saves billing-period changes and plan submissions through `updatePlan`, and redirects incomplete drafts to `businessRegistrationResumePath`; the compare route redirects incomplete drafts the same way and otherwise renders the comparison screen. The plan tab is enabled only when details are valid with target `/owner/register/plan` and marked completed once a plan is selected. Selecting a plan persists the selection and advances to the flyer route (`/owner/register/flyer`, `SPEC-registration-flyer.md`), which has its own `Flyer` tab; the `Publicar` tab unlocks once the last required step is complete and targets `/owner/register/publish` (`SPEC-registration-publish.md`). Details Continue saves details and navigates to plan. The shared header back control is shown on every non-landing view and goes from plan to the details path, from flyer to plan and from compare to plan. The `/owner` CTA resumes at plan when classification and details are complete without a plan, and at flyer once a plan is selected.
- **S6 — Documentation and verification.** Update the registration/owner-portal specs and README; keep focused suites, typecheck, Biome, architecture, singletons, migration drift and web build measurements green.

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
packages/api/src/client/plans.ts                                   client-safe plan catalog projection
packages/ui/src/business-registration/plan.ts                     billing periods, pricing, recommendation
packages/ui/src/business-registration/business-plan-screen.tsx    shared plan step screen
packages/ui/src/business-registration/business-plan-card.tsx      plan card
packages/ui/src/business-registration/business-compare-plans-table.tsx   comparison table
packages/ui/src/business-registration/business-compare-plans-screen.tsx  route comparison screen for every view variant
packages/ui/src/business-registration/routes.ts                   plan route, back and resume helpers
packages/ui/src/business-registration/step-navigation.ts          plan tab gating/completion
packages/ui/src/business-registration/draft.ts                    plan draft state and updatePlan
packages/ui/src/business-registration/use-business-registration-draft.ts  updatePlan + persistence
packages/db/src/schema/directory.ts                               plan_id / billing_period columns
packages/db/migrations/0030_brown_ultimo.sql                      migration
packages/api/src/domain/directory/contracts/business-draft.ts     plan contract schemas
packages/api/src/domain/directory/model/business-draft.ts         plan draft types and normalization
packages/api/src/infrastructure/directory/d1-business-draft-repository.ts
apps/web/app/owner/register/plan/page.tsx                         web plan route
apps/web/app/owner/register/plan/compare/page.tsx                 web compare route
apps/mobile/app/owner/register/plan/index.tsx                     native plan route
apps/mobile/app/owner/register/plan/compare.tsx                   native compare route
```

## Code Style

Keep the plan model pure and independent from the screens; the screen takes data from the model and dictionary and emits selection events; routes own persistence and navigation.

```ts
const recommended = recommendedBusinessPlan(category);
const selection = { planId: "trades", billingPeriod: "annual" };
```

## Testing Strategy

- UI: pure model unit tests (`plan.test.ts`), grouped registration screen/route-screen tests (cards, recommendation, billing switch, submissions, compare-route navigation from every view variant, compare table), route/step/resume helper tests, draft/hook tests and i18n parity.
- API: contract/router validation and serialization, model normalization, D1 repository mapping/upsert/round-trip/invalid stored values, client fetch/save validation and plan-offer projection.
- DB: schema columns, nullability and defaults.
- Web/mobile: plan and compare route rendering, persisted billing/plan changes, tab navigation, detail continuation to plan, compare navigation and incomplete-draft redirects; `/owner` resume to plan.

## Boundaries

- Always: keep prices and numeric limits derived from the shared plan catalog; ship all copy in es/en; validate stored plan values; scope drafts to the authenticated account; keep approved visuals unchanged; run focused and full checks.
- Ask first: changing plan prices/limits, adding payment/checkout to the registration flow, changing the plan catalog schema.
- Never: accept an arbitrary plan from storage without validation, expose another account's draft, add visible UI beyond the designs, apply migrations remotely without instruction.

## Success Criteria

- The plan step renders all three plans with the correct recommendation for the selected giro and annual pricing by default.
- Switching to monthly updates prices and persists the billing period; selecting a plan persists plan and period and survives reloads.
- Compare plans shows the full grouped comparison table on the dedicated `/owner/register/plan/compare` route on every view variant, with navigation back to plan.
- Details Continue reaches the plan step; the plan tab unlocks only with valid details; back returns from compare to plan and from plan to details; incomplete plan/compare URLs redirect to the first incomplete form; `/owner` resumes at plan once details are complete.
- Existing and new suites, typecheck, Biome, architecture, singleton, migration drift and web build checks pass.

## Open Questions

- Audio spots and push notifications are shown in the Commerce & Catalog comparison copy per design while `spotEligible` stays off in `ENTITLEMENTS` until the top-tier spot launch; aligned when the spot launch flag flips.
