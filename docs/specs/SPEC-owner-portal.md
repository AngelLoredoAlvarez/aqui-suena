# Spec: owner-portal — Aquí Suena for Business (by 17Labs)

> **Status: partial (2026-12-30).** The directory and billing procedures the portal consumes are implemented in `packages/api` — including plan entitlement enforcement, account deletion, CFDI issuing with email delivery, invoice history with signed downloads and cancellation with motives `01` (substitution), `02` and `03` — and lazy account provisioning means a first authenticated request already has its `accounts` row. The shared authentication presentation routes ship on web and mobile with a provider seam. The initial business registration capture screens ship in shared UI and at `/owner/register`, `/owner/register/subcategory`, `/owner/register/details`, `/owner/register/plan`, `/owner/register/plan/compare`, `/owner/register/flyer`, `/owner/register/products`, `/owner/register/products/form`, `/owner/register/services` and `/owner/register/services/works` on web and mobile with account-scoped draft persistence in D1 (`SPEC-registration-draft.md`, `SPEC-registration-plan.md`, `SPEC-registration-flyer.md`, `SPEC-registration-catalog.md`, `SPEC-registration-availability.md`), and `/owner` renders the designed zero-business empty state or the account's business list. The business detail screen renders the business logo and cover image, and the owner media procedures support a single replaceable cover (`photos.setCover` + `cover` media kind). The registration details screen now picks and locally previews logo and cover images at the detail-screen proportions: the shared inputs render selected previews in mobile/tablet/web sizes (72/80/96 px logo, 84/108/156 px cover), while the web picker validates JPEG/PNG/WebP, resizes to 1920 px and compresses to WebP under 2 MiB and the native picker resizes to 1920 px and compresses to WebP; persisting those uploads to R2/draft remains pending with server submission and publishing. The plan selection step (three plans, billing period toggle, category-based recommendation, compare route and draft persistence of plan/billing period) ships on web, tablet and mobile; the flyer capture step shared by every plan ships in `SPEC-registration-flyer.md` with local picker preview and persisted ownership declaration; the catalog step ships in `SPEC-registration-catalog.md` with product list/form templates, professional services, trade services/works/photos and persisted catalog data; the publish acceptance screen, paid-plan payment flow and Community published confirmation ship in `SPEC-registration-publish.md` at `/owner/register/publish`, `/owner/register/payment` and `/owner/register/published`; server submission, R2 upload persistence and the full owner dashboard/billing views remain pending; the onboarding reminder contract is in `SPEC-onboarding-reminder.md`.

## Objective

Aquí Suena for Business (by 17Labs): web-first portal where business owners create and maintain everything listeners see in Aquí Suena: products + prices, product photos (when applicable), working hours, phones, emails (when applicable), home-delivery flag (when applicable), and category. Gated by memberships. Users: verified owners. Success = an owner can go from signup to live listing without support.

## Tech Stack

- Web: React + Next.js (App Router) (portal is web-first; native read-only)
- Native: n/a for editing (owners use web)
- Navigation: TBD — `/owner`, `/owner/listings`, `/owner/billing`. No shared navigation package (no Solito); routes live in the apps.
- UI: Tamagui (forms, uploads, schedules)
- Data: tRPC + TanStack Query + React Hook Form + valibot resolvers
- Auth: Supabase Auth (Google, Facebook, email/password, OTP; 50k MAU free tier)
- DB: Drizzle + SQLite/D1 (same `businesses` tables as directory)
- Storage: Cloudflare R2 for photo uploads (presigned PUT, see SPEC-media-storage)
- Language: TypeScript strict
- Lint/format: Biome (replaces ESLint + Prettier)

## Commands

```
Dev web: pnpm --filter web dev
Build: pnpm -r build
Test: pnpm -r test -- --run
Lint: pnpm exec biome check --write .
Typecheck: pnpm -r typecheck
DB migrations: pnpm --filter @aqui-suena/db db:generate, then pnpm --filter @aqui-suena/api exec wrangler d1 migrations apply <db> --remote
```

## Project Structure

```
apps/web/app/owner/register/page.tsx                  → business category step
apps/web/app/owner/register/subcategory/page.tsx      → trade / professional subtype step
apps/web/app/owner/register/details/page.tsx          → business data step
apps/web/app/owner/register/plan/page.tsx             → account plan selection step
apps/web/app/owner/register/plan/compare/page.tsx     → mobile plan comparison route
apps/web/app/owner/register/flyer/page.tsx            → flyer capture step shared by every plan
apps/web/app/owner/register/products/page.tsx         → product catalog list step
apps/web/app/owner/register/products/form/page.tsx    → product form create/edit/delete step
apps/web/app/owner/register/services/page.tsx         → professional services or combined trade catalog step
apps/web/app/owner/register/services/works/page.tsx   → mobile trade work entries step
apps/web/app/owner/page.tsx                           → owner home: zero-business empty state or business list
apps/mobile/app/owner/index.tsx                       → native owner home route
apps/mobile/app/owner/register/flyer.tsx              → native flyer capture route
apps/mobile/app/owner/register/products/index.tsx     → native product list route
apps/mobile/app/owner/register/products/form.tsx      → native product form route
apps/mobile/app/owner/register/services/index.tsx     → native services route
apps/mobile/app/owner/register/services/works.tsx     → native work entries route
packages/ui/src/owner/                                → shared owner home state, list and routes
apps/web/app/owner/listings/page.tsx                  → CRUD listings (planned)
apps/web/app/owner/media/page.tsx                     → photo uploads (planned)
packages/ui/src/business-registration/                → shared capture screens, validation and routes
packages/api/src/routers/owner.ts                     → owner.createListing / updateListing / uploadPhoto (planned)
packages/ui/src/listing-form.tsx                      → shared form (planned, valibot-driven)
```

## Business registration capture (initial slice, 2026-12-29)

- Shared screens in `packages/ui/src/business-registration`: `BusinessCategoryScreen` (the nine fixed taxonomy giros with their icons and no custom "Otro" option), `BusinessSubcategoryScreen` (the fixed trades and professional-service subtypes with no custom "Otro oficio" / "Otra asesoría" options) and `BusinessDetailsScreen` (logo and cover inputs, business name, phone and WhatsApp with a country-code floating picker and `(###) ### ####` mask, address, weekly working days with multiple time ranges per day, special-date hours, home-delivery question with pricing/conditions sub-form, giro-dependent 24-hour emergency/service question, image-ownership declaration and legal links).
- Registration media inputs use `businessRegistrationMediaLayout` in one full-width overlay block (`business-media-overlay`): the cover input is a banner (84/108/156 px tall on mobile/tablet/web, shorter than the detail banner) and the logo input is a square (72 px mobile, 80 px tablet, 96 px web) positioned on top of the cover at the left inset by 8 px (`business-logo-overlay`), vertically centered on the mobile variant and bottom-aligned on tablet/web. Empty inputs keep the dashed placeholder: the logo shows a camera icon and the cover label pairs a picture icon with its text. A localized error message appears if the picker fails. Web (`apps/web/app/business-media.ts`) and native (`apps/mobile/lib/business-media.ts`) adapters pick an image, resize it to a 1920 px edge, compress it to WebP (the web path validates JPEG/PNG/WebP input and re-encodes at 0.55 when the first pass exceeds 2 MiB) and return a local preview URI; the shared screen owns the preview state and injects the pickers through `onPickLogo` / `onPickCover`. Selected images are previews only until media upload persistence is wired with business submission.
- Responsive routes on web (`apps/web/app/owner/register/`) and mobile (`apps/mobile/app/owner/register/`): `/owner/register`, `/owner/register/subcategory?category=trades|professional`, `/owner/register/details?...`, `/owner/register/plan` and `/owner/register/plan/compare`, rendered inside the shared auth shell and player dock.
- Pure validation and query helpers in `packages/ui/src/business-registration/rules` and `routes.ts`; all copy ships in the es/en dictionaries, including category and subcategory hints. Every registration form label — headings, step label, field labels, option cards, delivery toggle, ownership declaration, media labels and legal notice — uses the shared fitted text/label components so its font scales to the measured screen width (`FittedText` supports multi-line fitting for the declaration and legal notice).
- Design source: `docs/designs/screens/{movil,tablet,web}/s05-registro-del-negocio-y-eleccion-de-plan.md` (screens 5.3–5.11 and their tablet/web equivalents; the business-profile selector 5.2 and the web-only terms layout in `WebRegistro` remain pending). The 24-hour availability checkboxes are not part of the approved details design and await design ratification.
- Form input hardening and details: the business name input strips numbers/special characters (Unicode letters and spaces stay, validated again on submit); phone and WhatsApp inputs accept digits only, display the `(###) ### ####` mask and store local digits; each has a country-code button showing the selected country's flag and calling code that opens a floating picker anchored to the button (no blocking modal), flipping above or below according to available viewport space, with a scrollable list (using the shared hover scrollbar) of country calling codes showing each country's flag icon, spacing between the search field and the list, an accent-insensitive country-name search, and Mexico (`MX`, `+52`) selected by default; the popover closes on selection, close button, outside press, Escape on web, and Android hardware back. Work hours are structured as weekly day/range entries (`day`, `open`, `close` in canonical `HH:MM`) supporting several ranges per day, plus optional special dates (`label`, canonical `YYYY-MM-DD`, closed-all-day flag or several custom time ranges in `ranges`). Date inputs follow the selected locale (`DD/MM/AAAA` in Spanish, `MM/DD/YYYY` in English), both locales display and accept 12-hour times as `h:mm AM/PM`, and both persist the canonical `YYYY-MM-DD`/`HH:MM` values. Time inputs auto-complete while typing: compact or 24-hour digit entries (`1830`, `930p`, `9:30`) resolve to 12-hour `h:mm AM/PM`, and partial entries complete on blur using the field's current period. Each special-date card adds more custom ranges with an in-card add-hours action, prefilling the new range's opening time with the previous range's closing time and its closing time with the identical duration (wrapping past midnight) from that opening time, and places each range's remove action at the right edge like the weekly rows; removing the last range removes the special date, and closed days keep the remove action on the closed-all-day row. The closed-all-day checkbox uses a compact height so its spacing matches the time rows below, and single-line checkbox labels are vertically centered with their checkbox square while the multi-line ownership declaration stays top-aligned. The delivery toggle asks "¿Ofreces servicio a domicilio?" / "Do you offer home delivery?" and, when enabled, shows "Sin costo extra" / "Con costo extra"; paid delivery requires at least one condition (`distance`, `zone`, `minimum-order`, `schedule`, `other` with a description for `other`) shown as a compact checkbox list. The step/tab label stays "Tu negocio" (possessive `tu` is unaccented in Spanish). The details form is grouped into five labeled, rounded and bordered section cards with a surface background — Logo y portada, Datos del negocio, Horarios de atención, Entrega y disponibilidad and Permisos y legal — to separate the information requested by each block; the weekday selector keeps its seven buttons on one row across mobile, tablet and web, and the giro-dependent 24-hour questions use the same switch format as the home-delivery toggle with a tighter 4 px gap between switch rows. This grouping extends the flat layout in design screen 5.6.
- Account-scoped draft persistence for the classification, details, plan selection, flyer ownership declaration and catalog ships in D1 through `businessDrafts.get` / `businessDrafts.save` (`SPEC-registration-draft.md`, `SPEC-registration-flyer.md`, `SPEC-registration-catalog.md`); the `/owner` CTA resumes the next incomplete step (plan once classification and details are valid, flyer once a plan is selected), each screen hydrates from the saved draft, the shared header back control (shown on every non-landing view across mobile, tablet and desktop) navigates deterministically between the forms, and the top step tabs are sequentially gated so each tab unlocks only after the previous step is complete (the catalog requires the completed flyer and the Spot tab requires a completed catalog), while direct incomplete-step URLs redirect to the first unfinished form. Migration `0029_free_rachel_grey.sql` adds phone countries, weekly/special hours and delivery pricing/conditions columns, `0030_brown_ultimo.sql` adds `plan_id`/`billing_period`, `0031_tiny_runaways.sql` adds `offers_emergency_24h`/`offers_24h_service`, `0032_sweet_obadiah_stane.sql` adds `flyer_owns_media` and `0033_third_angel.sql` adds `catalog` to `business_drafts`; none is applied to staging yet.
- Plan selection (`SPEC-registration-plan.md`): shared `BusinessPlanScreen` renders three plan cards from the shared plan catalog with the category-recommended plan highlighted, annual/monthly billing toggle (annual by default), feature checklists, pricing note and compare-plans trigger. Every view variant opens the dedicated `/owner/register/plan/compare` route with the grouped comparison table; selecting a plan or switching billing persists `planId` and `billingPeriod` in the draft, the details Continue action moves to `/owner/register/plan`, and the shared header back control on every non-landing view returns from compare to plan and from plan to details.
- Flyer capture (`SPEC-registration-flyer.md`): shared `BusinessFlyerScreen` renders the designed "Tu flyer" form for every plan on mobile, tablet and web with an empty/selected vertical preview, local picker and replacement, ownership declaration, legal links and "Guardar flyer" action; submitting requires the preview and declaration. The `flyer_owns_media` column (migration `0032_sweet_obadiah_stane.sql`) carries `flyer.ownsMedia` through the draft contract, repositories, client and `updateFlyer` hook; selecting a plan navigates directly to `/owner/register/flyer`, the dedicated `Flyer` tab unlocks once a plan is selected and targets that route, the `Publicar` tab unlocks after the last required step and targets `/owner/register/publish` (`SPEC-registration-publish.md`), back returns to plan and `/owner` resumes at flyer once classification, details and plan are complete. Saving the flyer advances paid plans to the catalog step, while Community keeps the saved flyer step without a dead route.
- Catalog (`SPEC-registration-catalog.md`): shared screens render the product list/product form for Comercios & Catálogo (food ingredients/allergens, auto-parts fields and generic templates, local photo previews, ownership declaration and product persistence) and the services/works flows for Oficios & Servicios (professional quote-only services, trade service list with descriptions, optional prices, edit/remove actions and up to three local photos per service, plus work entries with title, description, optional service link (max 3 per service, 90 works total) and per-work local photo previews, with the work-photo ownership declaration). A dynamic content tab between Flyer and Publicar uses the plan and giro (Productos / Servicios / Asesoría); the catalog column (migration `0033_third_angel.sql`) persists in the draft with Valibot normalization and quotas from the plan catalog; the catalog tab unlocks only after the flyer is completed and marks itself completed once at least one product (Comercios & Catálogo), service (Asesoría/Profesional) or service or work entry (Oficios) exists, and the Spot tab unlocks only after that completed catalog. Web and mobile routes hydrate, guard and persist the catalog; the publish actions navigate to the publish acceptance route (`SPEC-registration-publish.md`).
- Not wired yet: submitting the form to `businesses.create`, persisting the selected logo, cover, flyer, product and work photos to R2/the registration draft, publishing, and the full owner dashboard/billing views. `businesses.create` currently has no WhatsApp, free-text hours or 24-hour availability fields, so the API contract needs a follow-up before submission. The cover API is ready for that slice: `media.presignUpload`/`media.confirm` accept the `cover` kind and `photos.setCover` sets or replaces a business's single cover at any time.
- Spot upload view (`SPEC-radio-spots.md`): shared `SpotUploadScreen` renders the empty, blocked, ready, uploading, upload-error and load-error states at `/owner/spots` on web and mobile; the registration flow adds a flag-gated `Spot` tab between the catalog and `Publicar` at `/owner/register/spot`, enabled only after the catalog step is completed, rendering `SpotCaptureSection` (local MP3 picker, preview, ownership declaration, validation and retry), gated by the `spotsUpload` feature flag and the Comercios & Catálogo `spotEligible` entitlement. Local MP3 picker, ownership declaration, preview playback and session-only spot state are wired; R2 upload persistence, scheduling and listener rotation remain pending.
- Publish and payment (`SPEC-registration-publish.md`): the `Publicar` tab unlocks after the last required registration step (Catalog for paid plans, Flyer for Community; Spot remains optional) and opens `BusinessPublishScreen` at `/owner/register/publish` with the "Antes de publicar" terms card, privacy summary button, age/ownership and terms/privacy declarations and plan-dependent CTA (`Aceptar y publicar` or `Aceptar y continuar al pago`). Paid plans continue to `/owner/register/payment`, where `BusinessPaymentScreen` renders the plan summary and card/cash/SPEI methods, card validation/tokenization and submitting/error states; `useBusinessRegistrationPayment` reuses `billing.checkout.create` and `billing.payments.get` with idempotency, and `BusinessPaymentResultScreen` covers cash/SPEI references, pending, card verification redirect, expired, declined, refunded and success states. `BusinessPublishedScreen` renders the Community confirmation. `businesses.create` submission and R2 media persistence remain pending.
- Onboarding reminder: signed-in `/owner` shows the `MiNegocioVacio` state (or the account's business list) and eligible accounts receive one localized email 48 hours after account creation; see `SPEC-onboarding-reminder.md`.

## Media and document viewer (planned)

The owner app must let a client **view photos and flyers, open invoice PDFs and
preview a spot's audio** without leaving the session. The media, photo, flyer and
invoice procedures exist; spot management and the viewer UI do not. This section
is the contract for that viewer.

### Data and reads

- **Photos:** `photos.listByBusiness` / `photos.getById` return a `url` resolved
  to a short-lived signed URL when the row has `mediaId`; legacy rows return
  their stored URL. These public reads only cover a visible business. The owner
  gallery should also work for a hidden or unpublished business: use
  `media.list` + `media.signedUrl` for the owner's rows, and add an owner-scoped
  photo read if the gallery needs the photo metadata. Uploads use
  `media.presignUpload` → direct R2 PUT → `media.confirm` → `photos.create` with
  `mediaId`. A business cover uses the same upload flow with kind `cover`
  followed by `photos.setCover({ businessId, mediaId })`, which replaces the
  business's single cover and deletes the previous media row and object.
- **Flyers:** the same write flow through `flyers.create`. The public
  `flyers.list`/`flyers.getById` reads are visibility-filtered; the owner preview
  for a hidden business needs the owner-scoped path described above or the media
  row's signed URL.
- **Invoices:** `billing.invoices.list` and `billing.invoices.downloadUrl`
  already return a 300-second signed URL with the CFDI filename and the right
  content type for `pdf` and `xml`. The viewer consumes those procedures; it
  never reads R2 directly and never proxies the bytes through the Worker.
- **Spots:** the `/owner/spots` upload view slice is implemented with local
  preview; the next slice wires the media pipeline (`kind: "spot-audio"`,
  `media.signedUrl` for the owner preview) and schedule persistence. The spot
  entitlement is exclusive to Comercios & Catálogo and the `spotsUpload` flag
  controls rollout (on in dev and staging).

### Libraries and tools

| Need                                     | Tool                                                                      | Status                              |
| ---------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| Lazy signed image with blur placeholder  | `@aqui-suena/ui/optimized-image` (Tamagui `Image` + IntersectionObserver) | installed                           |
| Server data and signed-URL caching       | `@tanstack/react-query`                                                   | installed                           |
| Native audio preview                     | `expo-audio`                                                              | installed (also used by the player) |
| Client image resize/compression (web)    | `browser-image-compression` or Canvas API                                 | candidate                           |
| Client image resize/compression (native) | `expo-image-manipulator`                                                  | candidate                           |
| PDF viewer (web/Tauri)                   | `react-pdf` (`pdfjs-dist` worker), lazily imported                        | candidate                           |
| PDF fallback (native/any)                | `expo-web-browser` / system viewer opened with the signed URL             | candidate                           |
| Optional waveform for spot preview       | `wavesurfer.js` (web only)                                                | optional                            |
| Server-side variants (AVIF/WebP/srcset)  | Cloudflare Image Resizing                                                 | rejected: zero-cost rule            |
| Free server-side variants                | `@jsquash/webp` / `wasm-image-optimization` in a Worker                   | candidate; CPU-bound                |

Rules: lazy-load the PDF bundle only when the viewer opens; use a single audio
instance and stop it on close; never render an invoice or media object from a
long-lived URL. All viewer and optimization tooling must stay on free tiers;
paid image services are excluded.

### Performance rules

- **Images:** compress before upload (max edge 1920 px, quality ~0.8, WebP when
  the encoder is available); use the `OptimizedImage` lazy path above the fold
  only with `priority`; reserve layout size; show the blur placeholder; prefer a
  thumbnail grid and fetch the full object only when the item opens. Without a
  variant pipeline, do not claim `srcset`; the plan is either client-generated
  thumbnails or a free Worker WASM pipeline, never a paid service.
- **PDFs:** the CFDI PDF is small (~55 KB); open it in a modal/viewer, fetch on
  demand, and keep the signed URL only for the session. No list prefetch of all
  PDFs; no full-document download for a thumbnail.
- **Audio:** stream the signed URL with `preload="metadata"`, no transcode, stop
  on close. The 30-second cap is enforced at `confirm`; the preview never
  replaces the listener's spot rotation.
- **Caching:** media keys are immutable, so the browser/native image cache can be
  long-lived; signed URLs expire in 300 seconds and are re-requested instead of
  persisted. The gallery must not block audio playback.

## Code Style

One schema drives form + API:

```tsx
// packages/api/src/schemas/listing.ts
import * as v from "valibot";
export const ListingSchema = v.object({
  name: v.pipe(v.string(), v.minLength(2)),
  category: v.picklist(["food", "clothing", "computing"]),
  phones: v.pipe(v.array(v.string()), v.minLength(1)),
  address: v.pipe(v.string(), v.minLength(5)),
  hours: v.array(v.object({ day: v.number(), open: v.string(), close: v.string() })),
  delivery: v.optional(v.boolean(), false),
});
export type ListingInput = v.InferOutput<typeof ListingSchema>;
```

Conventions: image upload via signed URLs; preview before publish; every mutation revalidates entitlements.
Contract note: ListingSchema `delivery` boolean stays; help text states true means the owner offers own transport; fulfillment is coordinated off-app via listed phone/WhatsApp + address; no logistics in V1.
Contract note: phone values use E.164 (`+` followed by 2-15 digits, first digit 1-9); malformed values are rejected by the shared listing schema.
Contract note: the `delivery` toggle maps to a conditional listener-side flag (rendered only when true, absent when false with no negative badge) via i18n dictionary: ES "Servicio a domicilio" / EN "Home delivery", no hardcoded UI copy.
Contract note: Comercios & Catálogo catalog categories are a controlled shared enum with i18n display names; owners cannot create arbitrary categories.

## Testing Strategy

- Framework: Vitest + Testing Library + headed Playwright for the owner happy path.
- Locations: `packages/ui/src/owner/owner-home-screen.test.tsx`, `packages/ui/src/business-registration/**/*.test.*`, `packages/api/src/server/routers/account/account.test.ts`, `apps/web/app/owner-*.test.tsx` and `apps/mobile/test/app/owner-*.test.tsx`.
- Coverage: unit (draft contract, entitlements, validators) → integration (tRPC account/draft procedures) → route tests for `/owner` and the registration routes on web and mobile. Playwright covers the owner registration happy path (`apps/web/e2e/owner-registration.spec.ts`) with a seeded browser session and `/auth/v1/*` + `/trpc/*` (draft, spots flag) fulfilled through `page.route`: `/owner/register` → details → plan → flyer → products → publish, asserting the `businessDrafts.get` read and the debounced `businessDrafts.save` payloads (classification, details, plan, flyer, catalog). The guards stay covered by `apps/web/e2e/owner-routes.spec.ts`. Server submission and R2 persistence remain pending, so the mocked draft dialog stands in for the backend until that work lands.

## Boundaries

- Always: require Supabase Auth + business ownership checks (short-lived JWT in Authorization Bearer for tRPC with server-side verification), validate with valibot, compress photos client-side before R2 upload, run `typecheck + lint + test` before commit.
- Always: upload business media through `media.presignUpload`/`media.confirm` with the business scope, preview it through `media.signedUrl` (owner), and link `photos`/`flyers` through `mediaId` instead of accepting arbitrary URLs; public reads are signed server-side for visible listings. The R2 key layout, signed reads and lifecycle are in `odd/tasks/feat-owner-media-r2.md`.
- Always: require an unchecked-by-default T&C + privacy-notice acceptance checkbox with links on signup (`/owner/access` Crear cuenta); `create-account` rejects without acceptance and plan/billing screens link the same terms; copy via i18n dictionary, no hardcoded strings.
- Always: restrict owner accounts to adults 18+ with contractual capacity (V1, no tutor/guardian path, no ID upload); `/owner/access` collects birthdate plus an unchecked-by-default 18+ attestation checkbox; `create-account` validates age server-side (18+) with valibot and rejects underage or missing attestation with a typed error without creating the account; birthdate is immutable after signup (support-only change with audit log); paid plans additionally require the Conekta payment method holder to match the account holder; copy via i18n dictionary, no hardcoded strings.
- Always: when `SUPABASE_JWKS_URL` is configured, verify the access token locally against the cached JWKS (RS256/ES256 signature, expiry and `sub`/`email`/`app_metadata.account_id` claims) before any remote call fallback: a locally valid token skips Supabase Auth `getUser`, a locally declined token without a remote client is unauthenticated, and asymmetric verification failures fall back to `getUser`. The provisioning check is cached per isolate for 30 seconds so an established account does not re-read D1 on every request; the cache is bypassed after the window and on any conflict/reclaim path.
- Always: create the `accounts` row lazily on the first authenticated request (`createContext`), keyed by `app_metadata.account_id ?? user.id`, with the session email trimmed and lowercased. The row is the foreign-key anchor for owned data; the signup profile (birthdate, T&C acceptance, 18+ attestation) is written later by `create-account`. The session email is re-synced when it changes, and `billing_email` is never touched. An email owned by another account id stays a conflict unless the session email is confirmed, the owning account is not a tombstone, and the owning Supabase user no longer exists: then the new login is bound to the existing account id through `app_metadata.account_id` instead of creating a second account or reassigning data. Details: `odd/tasks/feat-account-provisioning.md` and `odd/tasks/fix-orphaned-account-reclaim.md`.
- Always: let the owner erase their own account with no admin in the middle. Deletion removes the login first (the authenticated Supabase user id, including when the account id was bound through `app_metadata.account_id`), then media objects and rows, then businesses with their children, and leaves an anonymized `accounts` row (`deleted-<id>@deleted.invalid`, fiscal columns cleared, `deleted_at` set) because `subscriptions`, `payments` and `cfdi_invoices` are kept for fiscal retention. The freed email must be able to sign up again, and scheduled senders must skip tombstones. Details: `odd/tasks/feat-account-deletion.md`.
- Always: gate every important-data change (giro switch clearing product fields, hours/address edits, deletions of products/photos/spots/businesses) behind explicit user confirmation listing affected items with destructive defaults off; copy via i18n dictionary, no hardcoded strings.
- Always: record an append-only activity audit log (actor, action, entity, timestamp) in DB covering edits, publishes, uploads, deletes, T&C acceptance, and 18+ age attestation (including support-only birthdate changes), plus a visible owner activity section in the portal UI; log is immutable and never user-editable; copy via i18n dictionary, no hardcoded strings.
- Ask first: add a listing field, allow multiple branches per owner, enable native editing.
- Never: let one owner edit another listing, publish without entitlement check, store raw uploads without virus/size guards.

## Success Criteria

- Owner completes signup → listing → publish in <10 minutes unaided (headed e2e).
- Owner onboarding collects `businessProfile` (community business, home services/trades, or catalog-based commerce) and uses it to preselect the recommended plan without blocking a manual plan change; missing answers default to Comunidad.
- Owner forms expose plan-specific fields: Comunidad contact/flyer/location; Oficios & Servicios specialties, coverage area, work gallery, urgency badge, and diagnostic rates; Comercios & Catálogo categorized catalog, featured product/dish, social links, and accepted-payment icons.
- Photos render on listener sheet in <2s on 4G.
- Hours saved here drive correct open/closed in directory immediately.
- Comunidad-plan caps show inline upgrade hints, never silent failures.
- Oficios & Servicios and Comercios & Catálogo owners get an in-app suggestions/feedback channel to 17Labs (design pending with Claude Design).
- Auth provider is Supabase Auth (supersedes prior email-only OTP text where it contradicts). Enabled methods: Google, Facebook, email/password, OTP. Free-tier note: 50k MAU included.
- Web (Next.js App Router): session via `@supabase/ssr` cookie helpers with httpOnly, secure, sameSite cookies; secrets via env only; redirect/callback allowlists per provider.
- Native (Expo): session via SecureStore adapter; OAuth callback via custom-scheme deep link with dev build (auth.expo.io proxy deprecated); secrets via env only; redirect/callback allowlists per provider.
- tRPC: client sends short-lived JWT in Authorization Bearer; server verifies with Supabase before ownership checks.
- Provider-console prerequisites (pending): Google and Meta developer apps with allowlisted redirects.
- Email OTP (short expiry, attempt limits, single use) covers both account verification and password recovery; a password change closes other sessions. Owner verification requires no manual business review before publishing.
- Plan-change screens present Comunidad, Oficios & Servicios, and Comercios & Catálogo; downgrade flows list every affected field/content item (gallery, specialties, coverage area, urgency badge, diagnostic rates, categorized catalog, featured product, social links, and payment icons) and include a grace-period banner during the 7-day failed-renewal window.

## Future: owner support chatbot (deferred, decided 2026-10-15, updated 2026-10-23, prototyped 2026-11-03)

Scope is now defined in `SPEC-support-chatbot.md` (2026-11-04): read-only,
session-aware assistant covering plans (A), business directory (B), and the
owner's own business/invoices (D). No mutations; vector search for public
data, direct DB reads for owner-private data.

**Prototype (2026-11-03):** spike implemented in `packages/api` (`support.chat` router) using Cloudflare Workers AI (Llama 3.1 8B). Validated end-to-end: D1 plan catalog as RAG context, bilingual (es/en), prompt injection protection, fallback to Level 0 on error. V1 blockers remain: Supabase Auth, per-account/global daily caps, prompt sanitization (no personal/payment data).

**Retrieval upgrade (2026-11-04):** the full-catalog prompt injection was replaced by a `PlanCatalogRetriever` port. Default remains the full catalog; when the optional Vectorize binding is enabled (`aqui-suena-vectorize-plan-catalog` index, `@cf/baai/bge-m3` embeddings, seeded via a token-guarded `POST /admin/seed-vectors`), the router injects only the top-K most similar plans and falls back to the full catalog on any failure. AI Gateway observability is likewise optional and free, routed by passing `{ gateway: { id } }` to `env.AI.run()` (the `[ai_gateway]` top-level wrangler field is not supported). Deployed model: `@cf/meta/llama-3.1-8b-instruct-fast` (the base `@cf/meta/llama-3.1-8b-instruct` was deprecated 2026-05-30). Scope: learning exercise on real data; the business directory remains the future high-value use for vector search.

Owner-facing support assistant for payment and account help (card, cash (Conekta Efectivo), SPEI, receipts, failed payments, plan changes, downgrade). Strategy is two levels, decided to stay 100% free for now:

- Level 0 (rule-based, no backend): client-side intents + matcher + i18n responses in a shared package; simple chat UI in the owner portal; colocated matcher tests; honest fallback to human support. Doubles as the free-tier fallback later.
- Level 1 (deferred): tRPC `support.chat` behind Supabase Auth with per-account daily caps, Cloudflare Workers AI (free: 10k neurons/day) as the evaluated provider, optional `support.feedback` logging of unresolved queries to discover intents. Hard guards before any build: server-side restricted key only, per-account + global daily caps with auto-cutoff, sanitized prompts (never personal, payment, or Conekta data — free-tier content trains vendor models), provider abstraction for swap (Groq/OpenRouter), explicit fallback to level 0 on 429/overload.

Cloudflare Workers AI free-tier models: Llama 3.1 8B (general), Mistral 7B (multilingual). Recommendation: Llama 3.1 8B for Spanish/English support queries.

## Open Questions

- **Owner-scoped media reads:** the public photo/flyer reads hide unpublished businesses. The viewer needs a protected owner list/get (or must key the gallery off `media.list` + `media.signedUrl`) before it can show a hidden business.
- **PDF viewer:** `react-pdf`/`pdfjs-dist` gives an in-app viewer but adds bundle weight; the system viewer via `expo-web-browser` is lighter but leaves the session. Decide per platform with the viewer bundle budget.
- **Image variants:** client-generated thumbnails or a free Worker WASM pipeline (`@jsquash`). Paid Cloudflare Image Resizing/Images is excluded by the zero-cost rule. Until one lands, `OptimizedImage` serves the original signed object with lazy loading, a blur placeholder and the native expo-image disk cache.
- **Spot preview:** `expo-audio` on native and `HTMLAudioElement` on web/Tauri are the baseline; a waveform (`wavesurfer.js`) is optional and must not delay the preview.
