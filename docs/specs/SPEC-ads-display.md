# Spec: ads-display — Aquí Suena (by 17Labs)

> **Status: partial (2026-12-07).** `ads.carousel` ships ranked inventory with the designed empty state, and the shared card renders the flyer (`object-fit: contain`), the conditional delivery chip and the open-status badge, plus a fullscreen `FlyerLightbox` viewer with zoom, save and share. The card and the "Ver negocio" CTA open the business detail route on web, mobile and desktop; the standalone business-sheet placeholder is superseded. Flyer delivery marks the first carousel image as high fetch priority, starts the ads request and the first flyer download from an inline bootstrap before hydration, and no longer issues a full-size prefetch for adjacent flyers. The approved 5 s auto-advance is unchanged; a later flyer with a larger contained area renews the LCP candidate, so Lighthouse LCP on the landing reflects the rotation rather than the initial flyer download.

## Objective

"Listen and discover shops" in Aquí Suena: a sponsor carousel visible during listening that links to full listings without ever stopping audio. Comercios & Catálogo receives maximum priority, Oficios & Servicios receives elevated priority, and Comunidad uses standard community rotation. Users: listeners. Success = discovery without interrupting playback.

## Tech Stack

- Web: React + Next.js (App Router) + React Native Web
- Native: React Native + Expo (managed)
- Navigation: app-owned routes — web `/business?id=<id>`, mobile `/business/[id]`. No shared navigation package (no Solito); routes live in the apps.
- UI: Tamagui (carousel, cards, bottom/top sheet that coexists with persistent player)
- Data: tRPC + TanStack Query (`ads.carousel` ranked by plan priority + recency)
- DB: Drizzle + SQLite/D1 (reads `businesses` + `subscriptions`)
- Media: Cloudflare R2 for flyer images (presigned PUT upload, content-addressed keys, optimized delivery — see SPEC-media-storage)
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
```

## Project Structure

```
packages/api/src/server/routers/ads/carousel.ts  → ads.carousel (ranked by plan priority + recency, backed by getBusinessCarousel use-case)
packages/ui/src/ads-carousel/components/ads-carousel.tsx → carousel (shared, card anatomy below)
packages/ui/src/business-detail/            → shared business detail views (phone and wide)
apps/web/app/page.tsx                  → home with carousel under/over player
apps/mobile/app/index.tsx              → same on mobile
```

## Code Style

Ranking is deterministic and testable:

```tsx
// packages/api/src/ranking.ts
export function rankSponsors(input: { priority: number; updatedAt: number }[]) {
  return input.sort((a, b) => b.priority - a.priority || b.updatedAt - a.updatedAt);
}
```

Conventions: sheet overlays content but never unmounts the player; carousel auto-advances every 5s and pauses on interaction; impressions logged for future billing proof.

## Testing Strategy

- Framework: Vitest + Testing Library + headed Playwright.
- Locations: `packages/api/src/domain/ads/ranking.test.ts`, `packages/api/src/server/routers/ads/carousel.test.ts`, `packages/ui/src/ads-carousel/**/*.test.*` and e2e `apps/web/e2e/player.spec.ts` for playback continuity.
- Coverage: 100% on ranking; the card-to-detail flow is covered by unit tests and Playwright player checks, while a dedicated Playwright ads spec is still pending.

## Boundaries

- Always: keep audio playing across carousel/scroll/sheet, respect plan priority, log impressions, run `typecheck + lint + test` before commit.
- Ask first: add autoplay video ads, add interstitials, change ranking weights.
- Never: pause/stop audio when opening a card, show ineligible (unpaid/expired) sponsors,use raw `div` scrollers bypassing Tamagui.

## Success Criteria

- The whole flyer is visible inside the carousel panel at every breakpoint: no
  uploaded flyer content is cropped (verified headed with the seeded flyers at
  390×844, 1024×768 and 1440×900).
- Tapping the flyer opens a fullscreen viewer with the whole flyer. Web and
  desktop: `role="dialog"` + `aria-modal`, closes with Escape, a tap on the
  viewer or the 44×44 close button. Native: transparent `Modal` with
  `onRequestClose`. Auto-advance pauses while the viewer is open and a
  navigation drag never opens it.
- The viewer exposes save and share as separate actions. Native save writes the
  cached flyer to the photo library through `expo-media-library/legacy`
  (`saveToLibraryAsync`), loaded lazily on save, which keeps app startup
  independent of Expo Go 58 where the new class-based
  `ExpoMediaLibraryNext` module is not exposed at runtime; write-only photo
  access is requested only where the platform
  requires it (iOS and Android 10 or older), while Android 11+ inserts through
  MediaStore without a runtime permission. A denied permission shows one alert with an "Open
  settings" shortcut only when it cannot be requested again. Native share opens
  the system share sheet with the same cached file through `expo-sharing`. Web
  keeps a single download action from a blob. Save and share disable together
  while one is in flight.
- Zoom range is 1×–3×: both platforms pinch with two fingers and drag to pan;
  web/desktop also uses ctrl/meta + wheel, double click and `+`/`-`/`0`. The
  zoom resets when the viewer closes or the flyer changes, and panning is
  clamped to the viewport. On touch browsers the viewer reserves its gestures
  (`touch-action: none` plus iOS `gesturestart` prevention) so the page does
  not zoom under the pinch, and the carousel strip reserves horizontal panning
  (`touch-action: pan-y`) while vertical scrolling stays native. The viewer
  sits outside the carousel's drag surface and refuses responder termination
  while it owns a gesture, so the native capture-phase pan cannot cut a pinch
  or pan short.
- Carousel visible on home during playback on web and native from shared code.
- Carousel navigation: previous/next buttons and horizontal drag move exactly one flyer in either direction, wrap around, and are hidden when only one flyer exists. Manual navigation restarts the auto-advance timer; the old pagination dots are gone.
- The "Ver negocio" label uses the shared fitted-text helper: it scales with the breakpoint (15 px mobile, 16 px tablet, 17 px web) and shrinks to fit the details panel width when space is tight, never below 11 px.
- The first carousel flyer renders with `fetchpriority="high"` and never uses `loading="lazy"`; later flyers keep the normal priority. The carousel no longer issues an explicit full-size prefetch for adjacent flyers.
- The web landing consumes the inline `ads.carousel` payload exactly once and falls back to a normal request when it fails or fails validation, so the browser never issues a duplicate ads request.
- The approved 5 s auto-advance stays as designed. Because a newly visible flyer with a larger contained area becomes a new LCP candidate, Lighthouse LCP is bounded by the rotation; reaching the mobile LCP target requires a product decision to defer auto-advance until interaction.
- Tap card → sheet with name, products + prices, phone, address, open/closed, delivery flag; audio continues.
- Delivery flag in the sheet is informational only; tap resolves to a phone/WhatsApp + address contact handoff, never to dispatch or tracking in V1.
- Sheet delivery flag display is conditional (rendered only when delivery is true, absent when false with no negative badge) via i18n dictionary: ES "Servicio a domicilio" / EN "Home delivery", no hardcoded UI copy.
- Open-status badge is always visible on carousel card + sheet as exactly one of Abierto/Cerrado via i18n dictionary (ES "Abierto" / "Cerrado" + EN "Open" / "Closed"), server-derived from hours + now in the business timezone, same visibility tier as the delivery flag, no hardcoded UI copy.
- Delivery chip is rendered in the flyer next to the open-status badge only when `delivery` is true, via i18n dictionary (ES "A domicilio" / EN "Delivery"), with no negative badge when false. It uses theme tokens (`surface`, `borderColor`, `text`, `accent`) so it follows the active theme.
- The card meta line omits the delivery label on every breakpoint because the flyer chip carries it.
- Sponsors rank deterministically by plan: Comercios & Catálogo first, then Oficios & Servicios, then Comunidad, with recency as tie-breaker; no cap on Comunidad entries and no per-session cap (full ranked rotation). Exact weights are defined in SPEC-memberships once approved.
- Player dock (top/bottom) never overlaps carousel controls (verified headed).
- On tablets the detail sheet uses two columns (info fixed left, products scrolling right) instead of stretching the phone layout.

## Carousel visual anatomy (per platform)

Source of truth: the design export (`/home/angelo/Descargas/aqui-suena-designs/`,
sections 01 mobile / 09 tablet / 11 web, token sheet in `DESIGN_TOKENS.md`).
Every string below is quoted verbatim from the designs; do not reword UI copy.

### Global rules

- The ads carousel is **≈70 % of the height** and rotates one sponsored flyer
  per slide (example shows 4: `Anuncio 1 de 4`). Auto-advance 5s, pause on
  hover/focus/touch (already implemented).
- **Flyer prefetch**: while a flyer is visible, the previous and next flyer
  images are prefetched (browser `Image` on web, expo-image `prefetch` with the
  memory-disk policy on native). The carousel already receives every ranked
  flyer in one `ads.carousel` response, so only the images need warming.
- **Slide anatomy is identical across platforms**: the whole flyer image
  (`object-fit: contain`, centered) + a top-right chip row with the conditional
  delivery chip (`A domicilio` / `Delivery`, house icon) and the open-status
  badge + previous/next navigation buttons overlaid on the image. The gap left
  by the flyer's aspect ratio shows the `surface2` letterbox.
- **Flyer fit**: `cover` is rejected because uploaded flyers have arbitrary
  aspect ratios (seeded set ranges from 0.48 to 1.0) while the panel ratio
  varies by breakpoint (tablet 0.569, web 0.698, mobile 0.749), so covering
  cropped 15–43 % of the ad, including prices, phone numbers and the business
  name. `contain` guarantees no flyer content is hidden. This deviates from the
  design export's `fit=cover` and is an approved deviation.
- **Flyer viewer**: pressing the flyer opens `FlyerLightbox` with the current
  item snapshot. Web/desktop mounts a fixed overlay above the app
  (`role="dialog"`, `aria-modal`, i18n label) and native a transparent `Modal`
  with `onRequestClose`; both keep a 44×44 close button top-right, and the web
  overlay also closes on Escape and a tap over the viewer. `ZoomableImage`
  handles the 1×–3× zoom on both platforms: pinch with two fingers and drag to
  pan; web/desktop also supports ctrl/meta + wheel, double click and
  `+`/`-`/`0`. The web image uses Pointer Events for the pinch and suppresses
  the browser gesture (`touch-action: none`, `gesturestart`), so a phone
  browser zooms the flyer instead of the page; the carousel strip uses
  `touch-action: pan-y` so a horizontal swipe reaches the app and vertical
  scrolling stays native. Zoom resets when the viewer closes or the flyer
  changes. The viewer is rendered as a sibling of the carousel card, outside
  its drag surface, so the card's `overflow: hidden` cannot clip it and the
  carousel responder never enters the viewer's gesture ancestry.
- **Viewer actions**: a floating pill at the bottom center holds 44×44 zoom out,
  zoom in and reset buttons plus a download action, all labelled through i18n.
  The zoom buttons move 0.5× and are disabled at their limit (out/reset at 1×,
  in at 3×). Web/desktop downloads the flyer with `fetch` → blob → object URL
  as `flyer-<business-slug>.<ext>`; native downloads it into the cache with
  `expo-file-system` and opens the system share sheet with `expo-sharing`,
  falling back to `Linking` when sharing is unavailable (no permissions).
- **Flyer strip motion (unified)**: the flyer panel renders as a three-slide
  strip (previous / current / next, wrap-aware; the current flyer alone until
  the panel is measured or when only one flyer exists). Every navigation
  source — finger drag, prev/next buttons, auto-advance — runs one motion
  machine: the track parks at the commit offset for one frame (the slots
  reframe with the new index) and eases to rest with the quickLessBouncy
  timing (220 ms, no bounce). Web drives a plain CSS transform + transition
  on a raw track element; native binds the drag hook's shared Animated.Value
  (finger-follow on the UI thread, no per-frame re-renders) and settles with
  an Animated timing (220 ms ease-out, useNativeDriver). A rejected drag
  springs back the same way from wherever the finger released, and a new
  drag stops a running settle so the animation never fights the finger. The
  retired remount fade/slide layer (FlyerTransition + flyer-animation) is
  superseded by this motion. The badge and navigation buttons stay mounted
  outside the strip.
- **Navigation buttons**: circular 44×44 buttons in `surface` with a
  `borderColor` border and a chevron icon, vertically centred on the image
  (`left/right: 12`). They carry `aria-label="Anuncio anterior"` /
  `"Anuncio siguiente"` (per locale) and are hidden when only one flyer is
  available. Horizontal drag over the card follows the finger so the neighbor
  flyer peeks in from the edge; navigation is decided once, on release, by the
  shared 40 px horizontal-dominance threshold, and a rejected drag springs
  back with the same motion (so the 10–40 px range feels alive instead of
  dead). On every platform the strip drives the peek: web follows the live
  pointer offset while native claims the responder at the capture phase only
  after ~10 px of horizontal movement, so taps keep opening the flyer viewer
  and a claimed drag terminates the pending press instead. Native ignores the
  press that ends a navigating swipe only for a short window, so taps after a
  swipe reopen the viewer. `swipeDirection` ignores non-finite deltas, so
  platform events without the expected coordinate fields can never
  phantom-navigate. A manual navigation restarts the auto-advance timer. The
  flyer container keeps `role="group"` and `aria-label="Anuncio N de M"` for
  the current slide.
- **Card wrapper**: `border-radius: 28`, `border 1px --bd`, `overflow: hidden`,
  `background: surface`.
- **Badge row**: top-right (`right:12; top:12`), `gap:8`, aligned as one
  `XStack`. The delivery chip is a `.bd` pill with a house icon in `accent`,
  rendered only when the business delivers. The open-status chip is always
  present as exactly one of `Abierto` (success `--ok`) / `Cerrado` (danger
  `--er`) via i18n, never hardcoded (see Success Criteria). Both chips read
  `surface`, `borderColor` and `text` from the active theme.
- Palette tokens map 1:1 to the theme: `accent`=`--pr`, `ok`=`--ok`,
  `error`=`--er`, `muted`=`--mu`, `surface`=`--sf`, `surface2`=`--sf2`,
  `borderColor`=`--bd`, `text`=`--tx`, `bg`=`--bg`.

### Mobile (390×844) — `Main` / `Owner`

- Vertical card fills the space between header and player dock; image area is
  `flex:1` with badge + navigation arrows overlaid, then an info block (`padding:16`,
  `gap:6`): business **name** (`fs:22`, weight 700), **meta** line (`fs:14`,
  muted — e.g. `"Comida · Abre 8:00 AM"`; delivery is conveyed by the flyer chip,
  not the meta line), and CTA
  **"Ver servicios"** for contractor cards (`trades` plan or `trades` category)
  and **"Ver negocio"** for the other cards (primary pill, `margin-top:8`).
- Header row (48px): search field (`role=search`, placeholder `"Buscar"`) +
  assistant icon + language `ES` + menu icon. Player dock sits below (dark
  theme) or above (light theme).

### Tablet (1024×768) — `TabletLanding`

- **Two-column directory**, not a centered card: left column (300px) has search
  - category chips + the "Negocios" list; the right detail panel
    (`border-radius:28`, overflow hidden) holds the **flyer image panel
  (330px wide)** with badge + navigation arrows overlaid, and an info column: name (`fs:24`, fits one line; the font shrinks for long names),
    meta (`fs:14`, e.g. `"Comida"`), informational contact rows
    (phone / WhatsApp / address / hours, each `min-height:52` with a
    bottom border; they are not links, and their labels and values use the
    shared fitted-text sizing to adapt to the available width) and actions
    **WhatsApp / Get directions**
    on web and desktop plus **Call / WhatsApp / Get directions** on native.
- The info column is a flex column: name and meta stay fixed, the contact rows
  scroll when the panel is shorter than its content, and the "Ver negocio" CTA
  (paid plans only) plus the WhatsApp/Get directions actions stay pinned
  below the scroll area, so they are never clipped. The Call action is omitted
  on web and desktop, where the browser cannot place a call; WhatsApp carries
  the primary accent there while Get directions stays a pill. Native keeps
  Call primary, WhatsApp and Get directions as pills.
- The CTA is rendered only for the `trades` and `commerce` plans on wide
  layouts; contractor items show "Ver servicios" and the other paid items show
  "Ver negocio". Community items show the contact rows and the action chips
  without it.
- On web, the contact-list scrollbar stays invisible until the pointer enters
  the list, and hides as soon as the pointer leaves; the gutter is reserved so
  the panel does not shift on hover. The business directory on the left uses
  the same scrollbar. The web build draws these scrollbars itself, avoiding the
  native overlay fade in the desktop webview.

### Web (1440×900) — `WebLanding`

- Same two-column directory as tablet, scaled up: header 64px, sidebar 380px,
  **flyer image panel 480px wide**, name `fs:26` (fits one line; the font shrinks for long names), and the same scrollable
  informational contact list with the paid-plan CTA and pinned actions. Player dock is a
  full-width bar at the bottom with the extra control "Mover reproductor arriba
  o abajo".

### Empty state — `LandingVacio`

- While `ads.carousel` is pending, the carousel and the landing sidebar render
  skeleton cards. The empty state appears only once the query settles with no
  sponsors.
- Centered in the card: title **"No sponsored businesses yet"** (`fs:22`)
  and hint **"Check back soon: you will see businesses near you."** (`fs:14`,
  muted), both via i18n.

### Data model

`AdsCarouselItem` grows from `{ id, imageUrl, alt, href? }` to carry the card
fields: `{ id, imageUrl, alt, name, category, delivery, plan, opensAt, isOpen,
phone, address, hours, href? }` — `name` renders the title; `category` is the business
category enum rendered through the i18n `category` labels ("Comida"/"Food",
"Servicios"/"Services", …), `delivery` is a boolean that drives the conditional
flyer chip via the i18n `deliveryBadge` label ("A domicilio" / "Delivery").
`plan` is the resolved plan id (`community`,
`trades`, `commerce`); the wide CTA is rendered only for `trades` and
`commerce`, and contractor cards (`trades` plan or `trades` category) label it
"Ver servicios". `opensAt` is the next opening time in `H:MM`
format for a closed business, rendered via the i18n `opensAt` formatter
("Abre 8:00 AM" / "Opens 8:00 AM"). The mobile meta line composes category +
`opensAt`; the wide meta line composes category only, in one shared function
(see below); `isOpen` drives the badge;
`phone`, `address` and `hours` feed the wide landing contact panel (phone,
WhatsApp, address and a compact weekly schedule); the contact rows are
informational, not links, and the card and the "Ver negocio" CTA open the
business detail route. `href` stays unused. None of these user-facing strings are hardcoded.
These fields mirror what `businesses` exposes (category, delivery flag, hours,
contact data), so the carousel card, the landing directory panel, and the
business detail reuse the same contract without refactoring later. The carousel
now serves real inventory from `ads.carousel` (getBusinessCarousel use-case);
there is no static seed. When no sponsors are eligible, the carousel renders
the empty state ("No sponsored businesses yet").

### i18n additions (es / en)

`open` ("Abierto"/"Open"), `closed` ("Cerrado"/"Closed"), `delivery`
("Servicio a domicilio"/"Home delivery"), `deliveryBadge` ("A domicilio"/
"Delivery"), `category(value)` (Comida/Food,
Salud/Health, Comercio/Retail, Servicios/Services, Cómputo/Computing,
Otros/Other, unknown values fall back to the raw value), `opensAt(time)`
("Abre 8:00 AM"/"Opens 8:00 AM"), `phone` ("Teléfono"/"Phone"), `whatsapp`
("WhatsApp"), `address` ("Dirección"/"Address"), `schedule`
("Horario"/"Hours"), `call` ("Llamar"/"Call"), `directions`
("Cómo llegar"/"Get directions"), `weekdays` (Dom–Sáb / Sun–Sat),
`viewBusiness` ("Ver negocio"/"View business"), `viewServices` ("Ver servicios"/
"View services") for contractor cards, `noSponsoredBusinesses` ("No sponsored businesses yet"/"No
sponsored businesses yet"), `noSponsoredBusinessesHint` ("Check back soon: you will see businesses near you."/"Check back soon — you'll see businesses near
you here."), `adGroupLabel(index, count)` ("Ad N of M"/"Ad N of M").

`delivery` is canonical across all platforms: the mobile design's "Entrega a
domicilio" is a design inconsistency, superseded by "Servicio a domicilio".
The compact flyer chip uses the shorter `deliveryBadge` copy ("A domicilio" /
"Delivery").

### Scope boundary

The "card anatomy" unit owns the flyer card (image, badge, navigation arrows, name, meta
and CTA) rendered responsively across all three breakpoints. The landing shell
renders the tablet/web **read-only contact panel** (phone/WhatsApp/address/
schedule as display-only rows, plus WhatsApp/Get directions actions on web and
desktop and Call/WhatsApp/Get directions on native) from the carousel item's
contact fields; see `SPEC-landing.md`. The full directory **detail route** is
specified in `SPEC-business-directory.md` and implemented there, not here.

## Decisions (resolved)

- Meta line is structured, composed in one shared function — not a flat `meta`
  string (see Data model). Mobile composes `category` + `opensAt`; wide layouts
  compose `category` only. Category labels and the opening-time prefix are
  i18n; `opensAt` is omitted while the business is open or when it has no
  weekly hours.
- Delivery label is canonical `"Servicio a domicilio"` / `"Home delivery"` for
  the sheet; the mobile design's "Entrega a domicilio" is a design
  inconsistency. The flyer chip uses the compact `"A domicilio"` /
  `"Delivery"` copy.
- The flyer badge row carries only the conditional delivery chip and the
  open-status badge: no sponsorship/disclosure badge. Add a
  "Patrocinado"/"Sponsored" disclosure only if compliance or the business later
  requires it.
- The wide CTA is limited to the `trades` and `commerce` plans because those
  sheets expose more business information. Contractor cards use "Ver servicios";
  other paid cards use "Ver negocio". Community items keep the contact rows and
  the WhatsApp/Get directions actions (Call stays native-only); the mobile CTA
  uses the same "Ver servicios"/"Ver negocio" label.
