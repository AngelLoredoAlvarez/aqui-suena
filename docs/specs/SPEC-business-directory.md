# Spec: business-directory — Aquí Suena (by 17Labs)

> **Status: partial (2026-12-29).** Backend complete: directory routers, D1 repositories, ownership guards, visibility/hidden-parent filtering, plan entitlement quotas, pagination and `search.businesses` ship in `packages/api`. Businesses own at most one replaceable cover image (`kind: "cover"` photo + `cover` media kind, `photos.setCover`) rendered as a banner above the logo on the business detail; the owner upload UI remains pending with the rest of the owner portal. The landing shell renders a read-only sponsored business list and contact panel from `ads.carousel` (see `SPEC-landing.md`). The public detail route ships on web (`/business?id=<id>`, phone layout below 768 px and the wide two-column layout from 768 px) and mobile (`/business/[id]`), opened from the carousel CTA, the sidebar directory, search and the assistant; sidebar and mobile search include paid-first ranking, filters, recent searches, the shared header and the persistent player dock at every breakpoint. Contractor services render on a dedicated list screen mirrored from products (`/business/services?id=<id>` on web phone, `/business/[id]/services` on native), reached from the detail CTA; the wide detail keeps its services catalog panel. Clicking a service opens a dedicated service detail (`/service?id=<id>` on web, `/service/[id]` on native) mirroring the product detail with the service name, base price or quote label, description, disclaimer, media carousel from the matching work-entry photos (up to three per entry) and WhatsApp CTA. Product detail uses the same carousel for the product's own photos (up to three). The owner UI remains unbuilt.

## Objective

Single source of truth for Aquí Suena small-business listings (restaurants, clothing shops, etc.): name, giro and subcategory (food; trades → electrician; professional → lawyer), products with prices, product photos (when applicable), phone numbers, emails (when applicable), address, working hours, open/closed state, and home-delivery flag (when applicable). Users: owners edit via owner-portal; listeners read via ads-display sheets. Success = every paid listing renders complete, correct info without stopping audio.

## Tech Stack

- Web: React + Next.js (App Router) + React Native Web
- Native: React Native + Expo (managed)
- Navigation: app-owned routes — web `/business?id=<id>` (query route so the static export keeps the page), mobile `/business/[id]`. No shared navigation package (no Solito); routes live in the apps.
- UI: Tamagui (universal cards, sheets, image lists)
- Data: tRPC + TanStack Query (list/get with cache), valibot validation
- DB: Drizzle + SQLite/D1 (`businesses`, `services`, `products`, `photos`, `work_entries`, `flyers`, `hours`). `businesses` stores `category`, `subcategory`, `category_other` and `subcategory_other` as text; the API validates the taxonomy and the database keeps no enum or catalog table.
- Language: TypeScript strict
- Lint/format: Biome (replaces ESLint + Prettier)

## Commands

```
Dev web: pnpm --filter web dev
Dev mobile: pnpm --filter mobile start
Build: pnpm -r build
Test: pnpm -r test -- --run
Lint: pnpm exec biome check --write .
Typecheck: pnpm -r typecheck
DB migrations: pnpm --filter @aqui-suena/db db:generate, then pnpm --filter @aqui-suena/api exec wrangler d1 migrations apply <db> --remote
```

The SQLite adapter in `packages/api/src/server/local` serves API tests: it runs
the same D1 repositories against a SQLite file through `node:sqlite`; pending
migrations are applied on open, applied files are recorded in
`__local_migrations`, and the plan catalog is seeded. There is no remote
database for this local mode.

## Project Structure

```
apps/web/app/business/page.tsx               → listing route (web: phone and wide layouts)
apps/web/app/business/products/page.tsx      → products route (web phone; wide redirects to the detail)
apps/web/app/business/services/page.tsx      → services route (web phone; wide redirects to the detail)
apps/web/app/product/page.tsx                → product detail route (web)
apps/web/app/service/page.tsx                → service detail route (web)
apps/mobile/app/business/[id]/index.tsx      → listing route (mobile)
apps/mobile/app/business/[id]/products.tsx   → products route (mobile)
apps/mobile/app/business/[id]/services.tsx   → services route (mobile)
apps/mobile/app/product/[id].tsx             → product detail route (mobile)
apps/mobile/app/service/[id].tsx             → service detail route (mobile)
packages/db/src/schema/directory.ts          → businesses, services, products, work_entries, hours
packages/db/src/schema/media.ts              → photos, flyers
packages/api/src/server/routers/directory/   → directory CRUD routers (public child lists scoped per business, offset paginated)
packages/api/src/domain/directory/*.ts       → Business, Service, Product, Photo, WorkEntry, Flyer, Hour entities + InMemory repos + authorization/visibility guards
packages/api/src/infrastructure/directory/d1-*-repository.ts → D1 adapters for all 7 entities (full CRUD, deterministic created_at/id ordering)
packages/ui/src/business-detail/             → shared detail, products/services lists and responsive views
packages/ui/src/product-detail/              → shared product detail screen/view and loading hook
packages/ui/src/service-detail/              → shared service detail screen/view and loading hook
packages/ui/src/catalog-detail/              → shared catalog detail layout and skeleton used by product and service detail
packages/ui/src/player-landing/components/sidebar/business-card.tsx → shared list card
```

## Code Style

Functional components, Tamagui primitives + tokens, `kebab-case` files, `PascalCase` components:

```tsx
// packages/ui/src/business-card.tsx
import { Card, Image, Text, YStack } from "tamagui";

// No router imports in shared code: the app wires onPress to its own router
// (next/link on web, expo-router on native); there is no shared navigation package.
export function BusinessCard({
  name,
  category,
  open,
  onPress,
}: {
  name: string;
  category: string;
  open: boolean;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <YStack padding="$3">
        <Text>{name}</Text>
        <Text>
          {category} · {open ? "Open" : "Closed"}
        </Text>
      </YStack>
    </Card>
  );
}
```

Conventions: valibot schemas shared between API and forms; hours stored as weekly ranges and displayed as 12-hour times with AM/PM; `open` derived server-side from hours + now in the business timezone (stored IANA zone, never device time); no client-only open logic. Product photos and flyers link to the media row (`mediaId`) on Cloudflare R2 (see SPEC-media-storage): presigned PUT upload, server-generated immutable keys, client-side compression (max 2MB, JPG/PNG/WebP), immutable cache.

## Testing Strategy

- Framework: Vitest + Testing Library; Playwright headed for sheet flows.
- Locations: `packages/api/src/server/routers/**/*.test.ts`, `packages/ui/src/*.test.tsx`, e2e `apps/web/e2e/business-navigation.spec.ts`.
- Coverage: 100% on open/closed derivation and price formatting.
- Levels: unit (hours→open, phone/address formatting) → integration (tRPC list/get) → e2e (open listing from carousel, audio keeps playing).

## Boundaries

- Always: validate listing inputs with valibot, derive `open` from hours, show delivery only when applicable, enforce auth and business ownership on mutations (short-lived JWT in Authorization Bearer, verified server-side; a missing or foreign resource answers `NOT_FOUND` and a malformed id answers `BAD_REQUEST`), run `typecheck + lint + test` before commit.
- Always: public reads (`list`, `getById`) and public child lists exclude businesses with `hidden_at` set; the owner still sees and edits them through the owner-scoped endpoints.
- Always: public child lists (`products`, `services`, `photos`, `work-entries`, `hours`) are scoped to one `businessId`; the paginated ones accept `{ limit 1..100 default 20, offset >= 0 default 0 }` and return `{ items, limit, offset, nextOffset }` with no `total`; a hidden or missing parent answers `NOT_FOUND`; `hours` is unpaginated because it has at most seven rows.
- Ask first: add a listing field, change hours model, add image hosting provider (now R2 — see SPEC-media-storage).
- Never: expose owner emails/phones to scrapers without rate limits, hardcode categories in UI (use shared enum), stop audio when opening a listing.

## Search

`search.businesses` is the public directory read behind the landing search:

- Input: `{ q? (0..80, default ""), category?, subcategory?, openNow?, delivery?, limit 1..50 (default 20) }`; a provided subcategory must belong to the category, and either `q` has text or a category/subcategory is present.
- Matching is accent- and case-insensitive over the business name, the free-text category (`category_other`/`subcategory_other`) and product names. The response reports the source (`name`, `category`, `product`); the localized category label is resolved client-side into the category filter. An empty `q` with a category/subcategory is a category browse: every visible business in that filter is returned with `match: "category"`.
- Ranking: plan priority (`commerce` > `trades` > `community`), then match source (name, category, product), then name.
- Each result carries the giro, subcategory, free text, delivery, plan, open state, `opensAt` and `logoUrl` (the resolved signed URL of the business's `kind: "logo"` photo, or `null`), plus the matched product (name, price) when the hit is a product.
- The read path scans the visible businesses and joins products, hours, the active subscription and photos per business, mirroring the carousel; it does not require a flyer, so the search and the sponsored carousel are independent. A SQL/FTS optimization is a follow-up.
- The `/search` route renders the shared header and persistent player dock on web mobile, web tablet/desktop and native (including compact phones); the compact screen keeps only the shared search field below the header without a duplicate back control, and playback keeps running across search navigation.

## Success Criteria

- `business.get` returns full listing in <500ms p95 with correct `open` for current time.
- The business and product detail routes keep the persistent player dock visible on mobile, tablet, web and desktop, with the design's inline margins and a 12 px gap above the viewport bottom on tablet/web; when the dock is moved above, it keeps a 12 px gap below the header and a single 12 px gap to the detail card on every breakpoint, and opening a listing never pauses or hides playback.
- The business detail, products, product and service routes render skeletons while their data loads, including the web pre-hydration Suspense fallback, static HTML and viewport-resolution pass, and on native through the shared screens; web route skeletons use CSS media queries so the first paint matches the current viewport before hydration (no mobile-to-desktop skeleton flash), the skeletons fill the same footprint as the component they replace, keep the persistent player dock in place, and no "Cargando…" text is shown. Skeleton boxes cap their width to the container, wide business detail skeletons mirror the compact card and logo sizing below 840 px viewport height, and detail rows/actions stay inside their cards with clipped internal scroll areas; product list skeletons render only the rows that fit the viewport height.
- Listing sheet shows name, products + prices, registered services with base prices or `Precio a cotizar` / `Quote required`, photos, phones, address, hours, open/closed, delivery flag. `fetchBusinessDetail` loads products and services; the wide detail renders both sections in the catalog panel, while the mobile detail shows a "Ver servicios" CTA that opens the dedicated services list screen instead of rendering services inline below the contact card. The services list mirrors the products screen (loading skeleton, header count/prices, scrollable `ServiceRow` list with a work-photo thumbnail or store-icon fallback, service name, base price or quote label and chevron, persistent player dock) and the web/native routes redirect wide viewports to the detail panel; service descriptions are never rendered in the services list or the wide services catalog panel and appear only in the service detail view. The products list and wide products catalog panel render `ProductRow` with the product photo or placeholder, product title, price and chevron; product descriptions are never rendered there and appear only in the product detail view. Service rows are pressable in the list and in the wide catalog panel; selecting one opens the service detail (`/service?id=<id>` on web, `/service/[id]` on native), which mirrors the product detail with the service name, base price or quote label, description, disclaimer, business WhatsApp CTA and the shared loading/error states. Its visual is a media carousel of the available work photos attached to the work entry matching the service name (up to three per entry, valid URLs only), with previous/next buttons, dots and swipe drag and no auto-advance, falling back to the business's first work photo and finally to the store-icon placeholder when no work photo exists; product photos and logos are not used as work imagery. The product detail visual uses the same carousel for the product's own product photos (up to three, valid URLs only) and falls back to the image-icon placeholder when the product has no photos. The detail uses the wide catalog layout when either products or services exist.
- Delivery flag shown only when applicable: true means owner offers own transport or accepts a user-arranged courier coordinated via the listed contact; no in-app tracking, fees, zones, or dispatch in V1.
- Delivery flag display is conditional (rendered only when delivery is true, absent when false with no negative badge) via i18n dictionary: ES "Servicio a domicilio" / EN "Home delivery", no hardcoded UI copy. The detail card reads `business.delivery` from the validated `businesses.getById` payload.
- Open-status badge is always visible on card + sheet as exactly one of Abierto/Cerrado via i18n dictionary (ES "Abierto" / "Cerrado" + EN "Open" / "Closed"), server-derived from hours + now in the business timezone, same visibility tier as the delivery flag, no hardcoded UI copy. `businesses.getById` returns `isOpen` computed with `isOpenNow(hours, timezone, now)`, `businessDetailViewSchema` validates it, and the detail card renders Abierto/Cerrado and ok/error tone from `business.isOpen`.
- Opening a listing from web or native never pauses audio. The carousel CTA labels contractor cards (`trades` plan or `trades` category) "Ver servicios" / "View services"; the other cards keep "Ver negocio" / "View business".
- The `/search` and `/report` routes keep the shared header and persistent player dock visible on mobile, tablet, web and desktop, with the shared 12 px header/dock/content spacing when the dock is above, 12 px dock-to-content spacing and each shell's bottom padding (plus the native safe-area inset) when the dock is below, and no duplicate back control on compact search.
- No plan-tier badge is rendered in the public card or sheet; carousel priority is resolved server-side in ranking (see SPEC-memberships). The only plan badge is "Recomendado"/"Recommended" on the billing screen.
- Comunidad listings render direct contact details, one basic flyer, open/closed status, and map location with enforced limits (see SPEC-memberships).
- Oficios & Servicios listings can render specialties, coverage area, previous-work gallery, urgency badge, and base diagnostic rates.
- Comercios & Catálogo products allow at most three photos each under the current media cap; adding a fourth is rejected with PRODUCT_PHOTO_QUOTA_EXCEEDED, without asking an already-top-tier owner to upgrade.
- The demo catalog seed ships three photos per product and three per service work entry with deterministic `-2`/`-3` ids and asset paths (the existing first photo ids, R2 keys and rows stay unchanged), so product and service detail carousels render their full three-slide set in local and staging verification; `scripts/seed-staging-catalog.mjs` remains the single idempotent entry point.
- Seeded product and service descriptions are detailed multi-sentence texts (192–428 characters) with portions, ingredients, options, policies and selected multi-line bullet lists to exercise the detail "Información proporcionada por el negocio." block; quote-required services keep the `cotizar` wording and media rows are not touched by description-only seed runs (`--skip-images`).
- Contact rows are informational: they do not dial or open links. The Call, WhatsApp and Get directions buttons own the handoff; all web and desktop actions omit Call, while native keeps Llamar and WhatsApp.
- The business detail header renders a square logo (72 px on mobile, 80 px on tablet/wide, 96 px on tall wide viewports) filling its container with `objectFit: "contain"` when a `kind: "logo"` photo with a valid URL exists, or a monogram built from up to two significant business-name initials otherwise; product and work photos are never used as the logo. The logo appears beside the business name, status/delivery badges and report action on web and native. When the business has a `kind: "cover"` photo with a valid URL, the detail card renders it as a rounded top cover banner with `objectFit: "cover"` above the header (100 px on mobile, 140 px on tablet/compact wide, 220 px on tall wide viewports); without a cover no banner or placeholder is rendered, and product/work photos are never used as the cover. The shared view skeleton and the web route skeleton include a cover placeholder block with the same heights. Business listing cards in the landing sidebar, search results, assistant search results and native search reuse the same `BusinessLogo` component at 48 px with the same monogram fallback, reading `logoUrl` from `search.businesses` and `ads.carousel`.
- The mobile detail renders a full-height sheet: grabber, logo header with business name and badges, a scrollable contact list with icon circles (and a clock on the hours row), the products CTA and pinned actions.
- On phone widths the shared header keeps the design's 8 px top padding on the business detail route, on web mobile and native; tablet/web keep their existing top spacing.
- The mobile product detail card fills the height between the header and the player: 200 px media carousel, an internal scroll for the name/price row, description and disclaimer, and the full-width WhatsApp CTA pinned at the bottom of the card, so no empty gap is left above the player; on short viewports the text scrolls while the CTA stays reachable. The business products list and the product detail use the shared header directly; their old title rows and header contact actions are removed, and the product detail keeps its bottom WhatsApp CTA. The business products list keeps the designed 8 px top gap below the shared header on web mobile and native across its loading, error and loaded states when the dock is below, so the list card never touches the header; with the dock above, the shared dock layout replaces that inset with a 12 px header-to-dock gap and a single 12 px dock-to-card gap across all three states.
- The tablet/web product detail uses the two-column design from 768 px: the photo card on the left (400 px at tablet, 560 px at wide) and the info card on the right, with the WhatsApp CTA pinned to the bottom of the info card; only phones keep the single-column product layout.
- The tablet/web detail card sizes itself to the viewport and its content: the left card is 380 px at tablet and 480 px with a products panel at wide (full width capped when there is no panel), the logo is 80 px at tablet and 96 px at wide when tall, dropping to 80 px with compact paddings on short viewports so every contact row and the action buttons stay visible. The business name, product/contact text, product CTA, products count and action labels use the shared fitted-text sizing; the contact and products lists use the web scrollbar (hover on tablet/web, scroll on web mobile) and the native scrollbar when the content overflows, hiding again when idle. The contact list scrolls inside the card so the action buttons and the player dock stay visible, and the card row leaves only the player's single 12 px block margin on the dock side in either dock position: when the dock is above, the detail's designed content top padding is omitted so the gap between dock and cards stays 12 px instead of doubling. Tablet/web contact rows are text-only (no icon circles), matching the design.
- Native tablet uses the wide layout from 768 px; phones keep the mobile sheet.
- The wide detail places the back button beside the business name; phones use the shared header, which pairs the back button with the Aquí Suena brand-mark button (returning to the landing), places the search icon immediately left of the assistant and no longer repeats the app title.
- Phone values use E.164 (`+` followed by 2-15 digits, first digit 1-9); `tel:` links retain the `+`, while `wa.me` links omit it.
- One location per business in V1 (single address + hours + timezone); a second branch registers as another business on the same account.
- Category is a two-level fixed taxonomy shared between API, forms and UI. Registration offers ten fixed giros: Comida, Bebidas, Salud, Autopartes, Ferretería, Cómputo, Ropa y calzado, Belleza, Oficios and Asesorías; users cannot create custom giros or subtypes, so `Otro`, `Otro oficio` and `Otra asesoría` are not selectable and the registration forms have no free-text category/subtype inputs. Oficios requires one of thirteen fixed oficios, Lavanderías included; Asesorías requires one of twelve fixed asesorías; Salud exposes Dentistas. Bebidas (`beverages`) covers businesses whose main offer is beverages for takeaway, delivery or on-site consumption, from cold and hot non-alcoholic drinks to alcoholic beverages; prepared-food businesses where drinks are secondary stay in Comida, and Bebidas has no required subtype and behaves as a commerce category (Comercios & Catálogo recommendation and the 24-hour service question). The legacy stored values `other`, `other-trade` and `other-professional` with their `category_other`/`subcategory_other` text remain readable for existing directory rows and legacy API fixtures, while registration normalization drops them to `null` and never persists a custom value. Every non-custom value rejects free text. The old `retail` and `services` values are retired: no row keeps them and the API rejects them. Display names come from the i18n dictionary.
- Inventory and stock management are owner-side responsibilities and out of scope for Aquí Suena V1; the app displays reference prices and catalog data only.
- Stats count a carousel view after 2s visible and a detail visit on sheet open, with detail visits as the primary stat.

## Open Questions

- Image hosting: resolved — Cloudflare R2 (free tier: 10GB + 1M Class A ops/month + egress free). See SPEC-media-storage for upload flow and optimization.
