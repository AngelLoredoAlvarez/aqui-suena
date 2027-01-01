# Spec: registration-catalog — Aquí Suena (by 17Labs)

> **Status: implemented (2026-12-30), uncommitted.** Adds the content step between Flyer and the Publish tab: products for commerce plans and services/works/photos for service plans. Catalog media previews stay local; the catalog data persists in the account-scoped registration draft through migration `0033_third_angel.sql` (not applied remotely). The final publish acceptance screen and payment flow ship in `SPEC-registration-publish.md`.

## Objective

Let an authenticated owner register the products or services offered by the business after saving the flyer and before the final publish step. Success means the registration flow renders the approved product and service screens on mobile, tablet and web, validates and persists the structured catalog in the account draft, exposes the dynamic content tab between Flyer and Publicar, and keeps navigation, guards, resume and draft hydration deterministic without creating dead screens.

## Scope

- Shared catalog step for paid plans:
  - Commerce plan: product list and product form with food, auto-parts and generic templates.
  - Trades plan with `professional` giro: price-less services with modality and custom-quote notice.
  - Trades plan with other service giros: services with optional price, work entries with title, description and per-work photo previews; mobile keeps the 1 of 2 / 2 of 2 sequence and tablet/web render the combined "Servicios y trabajos" screen.
- Catalog persistence in `business_drafts` through a generated migration, Valibot contracts, normalization, D1/in-memory repositories, router serialization, client validation and the registration draft hook.
- Dynamic content tab between Flyer and Publicar, enabled when classification, details and plan are complete for a paid plan, with label Productos / Servicios / Asesoría.
- Flyer submit destination: paid plans advance to the matching catalog route; Community keeps the saved flyer step without navigating to a nonexistent publish screen.
- Web and mobile routes, guards, deterministic back navigation, `/owner` resume and hydration.
- es/en copy with fitted labels and text, accessibility, existing component reuse, documentation and verification updates.

Out of scope: R2 media persistence for flyer/product/work images, submitting to `businesses.create`, the Publish acceptance screen, payment, audio spots, changing plan prices or limits, and applying migrations remotely.

## Decisions

- Product quota comes from the plan catalog: Comercios & Catálogo allows 50 products (`ENTITLEMENTS.commerce.products`), so the UI displays the real quota instead of the illustrative 100 from the design. Services, work entries and photo limits also come from the plan catalog projection.
- Product templates derive from the giro (`food` → Comida, `auto-parts` → Autopartes, everything else → Genérica); the design's non-functional "Cambiar" template button is removed.
- Asesoría adds an "Agregar servicio" action below the modality and quote notice, following the same add-service pattern as Oficios.
- Flyer images stay local previews. Only `flyer.ownsMedia` persists; after a reload `/owner` resumes at Flyer so the owner selects the image again. Catalog product photos and per-work photos are also local previews; product ownership and the shared work-photo ownership declaration persist, while per-work photo previews live only in the current form session.
- The product list omits the audio spot card until the spots slice exists; no dead link is rendered.
- The product list renders a single `Tus productos` heading with the plan quota aligned to the right; the design's duplicated smaller heading is removed.
- The product form omits the template label because the template derives from the giro. The price input shows a `$ 0.00` placeholder, the description is labeled `Descripción del producto`, renders a multiline text area and grows to fill the remaining height of the wide left column.
- Food products show a palette of suggested ingredient chips above the custom ingredient adder; selecting a chip toggles that ingredient in the product, and the suggested list ships 26 localized options in es/en.
- Product photo containers are 96 px so the selected image is visible; the description text area cannot be resized and shrinks to keep the columns balanced. The product form has no custom-field editor: product data stays limited to the declared fields.
- The trade catalog is labeled "Servicios y trabajos" and drops the "Aplica para oficios y servicios como electricistas, plomeros o dentistas." sentence from its intros. Its main blocks use the same bordered `BusinessFormSection` cards as the business-details form: Services, Works, and Permissions and legal. Services render as list rows with optional descriptions, edit/remove actions, an optional price field and an `n de quota` count; each service form supports up to three local photo previews in flexible containers sized 120/132/156 px on mobile/tablet/web. Work entries carry a title, description and up to the plan limit of local photos attached to each entry; service and work descriptions render as taller non-resizable multiline text areas; the separate global work-photos section and mobile photos step are removed, so mobile uses two steps (`1 de 2`, `2 de 2`) and the shared work-photo ownership card stays in the Permissions and legal section. Oficios allows 90 work entries so 30 services can each link three previous jobs.
- Completed jobs link to a single service through an optional `serviceId` (one service has many jobs), capped at `workEntriesPerService` (3) jobs per service, and Oficios allows up to 90 work entries so all 30 services can reach the three-job link cap. The work form offers the defined services as selectable chips, disables a service once it has three linked jobs and states the limit in helper copy; the work row shows the related service name, removing a service clears its jobs' links, and normalization drops links to services that do not exist or exceed the limit.

## Requirements

- **S1 — Catalog draft model.** `business_drafts` gains a nullable `catalog` JSON text column through a generated migration. The catalog payload contains `products`, `services`, `workEntries` and `workPhotos: { ownsMedia }`. Products carry `id`, `name`, `priceCents`, `description`, ingredients, allergens, auto-parts fields (`partCode`, `brand`, `condition`, `warranty`, `compatibility`) and ownership. Services carry `id`, `name`, `description`, modality (`in-person`, `online`, `home` or null) and an optional nullable `priceCents` defaulting to null when absent; the Oficios plan allows 90 work entries (30 services × 3 links per service) and 3 local photos per service preview. Work entries carry `id`, `title`, `description` and an optional nullable `serviceId` defaulting to null when absent; at most `workEntriesPerService` (3) work entries may reference the same service. Valibot rejects invalid payloads with `BAD_REQUEST`; D1/in-memory repositories round-trip the catalog and malformed stored JSON/schema raises `DataIntegrityError`.
- **S2 — Normalization.** Normalization keeps only the catalog section that belongs to the selected plan (`commerce` → products; `trades` → services and work entries; `null`/`community` → empty). For `professional` giro it keeps services only, clears works/photos and clears each service `priceCents`; for other service giros it keeps the trimmed service description and optional price while clearing modality. Work entry `serviceId` values are kept only when they reference a normalized service in the same catalog and become null otherwise; at most `workEntriesPerService` (3) links per service are kept and extra links become null without dropping the work. Product fields are trimmed, relevant template fields kept (food: ingredients/allergens; auto-parts: part/brand/condition/warranty/compatibility; generic: neither), duplicates removed from tag lists, and plan quotas enforced. Service/work/product lists preserve unique ids.
- **S3 — API, client and hook.** `businessDrafts.get`/`save`, the client `fetchBusinessDraft`/`saveBusinessDraft`, and `useBusinessRegistrationDraft` include `catalog`; the hook exposes `updateCatalog(patch)` in the ordered debounced save queue and session cache. Existing callers still send the full draft shape.
- **S4 — Product list.** `BusinessProductsScreen` renders the count against the plan quota, product rows with thumbnail placeholder, name, formatted price and edit action, an add-product action, and the publish action wired to the publish route (`SPEC-registration-publish.md`). Add/edit actions call the route callbacks.
- **S5 — Product form.** `BusinessProductFormScreen` renders no template label, up to three local photo previews with 96 px containers and add/remove/picker error handling, name, formatted price with a `$ 0.00` placeholder, a non-resizable multiline `Descripción del producto` field that fills the remaining height of the wide left column, template-specific fields, ownership card with legal links, save action and, when editing, delete with explicit inline confirmation. Food shows a palette of suggested ingredient chips above the custom ingredient adder and allergen toggles; auto-parts shows part code, brand, condition chips, warranty and compatibility chips; generic shows only common fields. Validation requires name, positive formatted price and ownership. Saving upserts the product and deleting removes it from the draft.
- **S6 — Asesoría.** `BusinessProfessionalServicesScreen` renders name above a taller multiline description, modality choice, custom-quote lock notice, add-service action, added-service chips with remove action, quota error at the plan limit, and the disabled publish action. Added services persist with name, description and modality.
- **S7 — Oficios.** Mobile renders Services (1 of 2) and Work entries with per-work photos (2 of 2) as separate screens; tablet/web render the combined "Servicios y trabajos" screen with services on the left and works, ownership and save on the right. Services render as list rows showing name, optional description, formatted optional price when set and up to three local photo previews, with an `n de quota` count; service add validates a non-empty name, accepts an optional description and an empty or positive optional price, attaches up to three local photos, and enforces the plan quota. Each service row exposes an edit action that loads its data back into the form to save changes (or cancel) without changing its id, plus the remove action. Work add validates title and description with the personal-data warning and work quota (90 entries on Oficios), and offers an optional related-service chip chosen from the defined services, disabled once that service already has `workEntriesPerService` (3) linked jobs; each work entry attaches up to the plan limit of local photo previews in the add form, and the work list shows title, description, related service name and photo thumbnails. The ownership card declares work-photo ownership. Service/work removal updates the draft, and removing a service clears that service from its linked work entries.
- **S8 — Content tab and navigation.** `businessRegistrationStepTabs` inserts a `catalog` tab between Flyer and Publicar only when a paid plan is selected, with a dynamic `Productos` / `Servicios` / `Asesoría` label derived from the plan/giro, enabled only once classification, details, plan and the flyer step (`flyer.ownsMedia`) are complete, and marked completed once the catalog has at least one product (Comercios & Catálogo), one service (Asesoría/Profesional) or one service or work entry (Oficios); it targets the matching root route. Community and drafts without a selected plan do not show the catalog tab. When `spotsUpload` is enabled, a `Spot` tab follows the catalog and precedes `Publicar`, targeting `/owner/register/spot` and enabled only after the catalog is completed (`SPEC-radio-spots.md`). Sublabels use the short step labels (`Productos`, `Servicios (1/2 de 2)`, etc.). Flyer submit navigates to the catalog root for paid plans and stays on Flyer for Community. Back paths: products → Flyer, product form → products, services → Flyer, works → services, spot → matching catalog root (or Flyer without a classification). `/owner` keeps resuming at Flyer once a plan is selected.
- **S9 — Routes and guards.** Web and mobile expose `/owner/register/products`, `/owner/register/products/form?id=`, `/owner/register/services` and `/owner/register/services/works`. Incomplete prerequisites redirect through `businessRegistrationResumePath` (including a catalog route visited before the flyer is completed); route/kind mismatches redirect to the matching catalog root; professional works redirect to services; unknown product ids redirect to the product list; spot routes additionally redirect to the matching catalog root while the catalog is incomplete. Product pages hydrate from and persist to the draft; service pages persist add/remove changes; mobile step actions navigate deterministically.
- **S10 — Copy and accessibility.** All new copy ships in es/en; labels and headings use fitted components; controls expose button/checkbox/link roles and labels; no hardcoded UI text; existing media, ownership, field, chip and layout primitives are reused.
- **S11 — Documentation and verification.** Update `SPEC-registration-draft.md`, `SPEC-registration-plan.md`, `SPEC-registration-flyer.md`, `SPEC-owner-portal.md`, `README.md` and `CONSTRAINTS.md`; run focused and full suites, coverage thresholds, typecheck, Biome, architecture, singletons, migration drift, measured static export build and Playwright e2e.

## Tech Stack

TypeScript strict, Drizzle + SQLite/D1, Valibot, tRPC + Hono Worker API, React + Tamagui shared UI, Next.js App Router web, Expo Router native, Vitest + Testing Library.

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
packages/db/src/schema/directory.ts                                   catalog column
packages/db/migrations/0033_third_angel.sql                          generated migration
packages/api/src/domain/directory/contracts/business-catalog.ts      catalog schemas, constants and types
packages/api/src/domain/directory/contracts/business-draft.ts        catalog in save input
packages/api/src/domain/directory/model/business-draft.ts            catalog types and normalization
packages/api/src/client/business-catalog.ts                          client-safe catalog exports
packages/api/src/client/business-draft.ts                            catalog payload/response validation
packages/api/src/infrastructure/directory/d1-business-draft-repository.ts
packages/api/src/infrastructure/memory/directory/in-memory-business-draft-repository.ts
packages/api/src/server/routers/directory/business-drafts.ts         catalog serialization
packages/ui/src/business-registration/catalog.ts                     catalog UI model and mutations
packages/ui/src/business-registration/rules/business-catalog-validation.ts
packages/ui/src/business-registration/business-products-screen.tsx
packages/ui/src/business-registration/business-product-form-screen.tsx
packages/ui/src/business-registration/business-professional-services-screen.tsx
packages/ui/src/business-registration/business-trade-catalog-screen.tsx
packages/ui/src/business-registration/business-catalog-photo-picker.tsx
packages/ui/src/business-registration/business-chip.tsx
packages/ui/src/business-registration/draft.ts                        updateCatalog
packages/ui/src/business-registration/use-business-registration-draft.ts  updateCatalog
packages/ui/src/business-registration/routes.ts                      catalog routes, back and guard paths
packages/ui/src/business-registration/step-navigation.ts             catalog tab gating
apps/web/app/owner/register/products/page.tsx                        product list route
apps/web/app/owner/register/products/form/page.tsx                   product form route
apps/web/app/owner/register/services/page.tsx                        services root route
apps/web/app/owner/register/services/works/page.tsx                  mobile work entries route
apps/mobile/app/owner/register/products/index.tsx                    mobile product list route
apps/mobile/app/owner/register/products/form.tsx                     mobile product form route
apps/mobile/app/owner/register/services/index.tsx                    mobile services route
apps/mobile/app/owner/register/services/works.tsx                    mobile work entries route
```

## Code Style

Keep catalog normalization and validation pure; screens own local form/preview state and emit changes; routes own draft persistence, guards and navigation; the hook only persists through the client subpath.

## Testing Strategy

- API: contract/router validation, normalization rules per plan/giro/template, D1 and in-memory round trips, malformed stored catalog, client fetch/save validation and account scoping.
- DB: schema column checks and migration test.
- UI: pure validation/model/route/step tests, grouped screen tests for every variant and template, picker/previews, validation errors, add/edit/delete flows, tab gating, copy parity and hook queue.
- Web/mobile: route hydration/persistence/guards/back navigation, flyer destination by plan, `/owner` resume.
- Full checks: full test suites, coverage thresholds, typecheck, Biome, architecture, singletons, migration drift, measured static build and Playwright e2e.

## Boundaries

- Always: validate with Valibot; persist only declared catalog fields; scope drafts to the authenticated account; keep copy in es/en; mark destructive product deletion with explicit confirmation; reuse existing form, media, ownership and layout primitives; capture RED tests before implementation; document measurements.
- Ask first: visible UI additions beyond the approved design and recorded decisions, persisting media to R2, changing plan limits or prices, wiring payment or publishing.
- Never: accept arbitrary catalog values from storage, expose another account's draft, navigate to a dead publish screen, add stubs/TODOs/suppressions, commit without explicit instruction, or apply migrations remotely.

## Success Criteria

- Paid plans show the content tab with the correct label and route between Flyer and Publicar; Community keeps Flyer saved and continues to publish; the Publish tab opens the acceptance screen.
- Product list/form and service/asesoría/oficios screens match the approved layouts with the recorded decisions, validate inputs and persist add/edit/remove changes in the draft.
- Malformed stored catalog data raises `DataIntegrityError`; invalid payloads are rejected with `BAD_REQUEST`.
- Guards and deterministic back navigation work on web and mobile; `/owner` resumes at Flyer after a plan is selected.
- Focused and full checks, coverage thresholds, typecheck, Biome, architecture, singletons, migration drift, measured web build and Playwright e2e pass.

## Open Questions

- Flyer, product and work photo persistence to R2 and publishing to `businesses.create` remain for the submission slice.
- The Publish tab and final content actions open the publish acceptance route shipped in `SPEC-registration-publish.md`.
