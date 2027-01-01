# Spec: landing — Aquí Suena (by 17Labs)

> **Status: partial (2026-12-10).** The shared responsive shell ships: mobile
> header/search icon/assistant/language/theme/menu + carousel + player dock; tablet/web
> header + sponsored directory (300/380 px) + carousel detail panel with contact
> rows/actions + dock; the theme toggle works and persists on web and native. The top header
> is persistent on every non-landing route on web and native, rendered by the
> shared app shell, including compact `/search` and `/report`; the transient
> `/auth/callback` route renders no body or dock while resolving OAuth. On mobile
> non-landing views the header shows the back button beside
> the Aquí Suena brand-mark button (which returns to the landing), with the search
> icon, assistant, a compact language pill, theme and menu controls grouped on the
> right and the search icon immediately left of the assistant; the mobile landing
> header groups the same controls on the right with search left of assistant,
> while the landing keeps its own. The business products and services lists
> and the product and service details use the shared header directly; their old title rows and
> header contact actions are removed. On web mobile and native phones the shared header is
> shown on the business products and services lists, the product and service details, `/assistant`, `/search`
> and `/report`. The search screen drops its old back control and keeps only the
> shared search field below the shared header, so compact phones do not duplicate
> navigation controls; `/search` and `/report` render the persistent player dock
> through `PlayerDockLayout` + `PersistentPlayer`. Every route that renders
> the shared header keeps the same designed 8 px top margin at phone and tablet widths,
> including `/report` and `/search`; the web wide header uses 0 to match the landing. The compact
> assistant header omits the theme toggle, and the assistant conversation renders only its
> title row below it because the shared header owns the back action. Compact search keeps the shared header including its theme toggle. On `/assistant` the search icon renders only in the mobile variant
> (mobile web and native phones); tablet and desktop keep the shared header without the search
> icon. On other non-landing routes tablet and desktop keep the search icon left of the
> assistant. The tablet/web
> sidebar search queries `search.businesses` with a 300 ms debounce and keeps the
> last five searches locally; the mobile search pill opens the `/search` route
> on native and web with categories, recent searches and results. Playback is
> provided above the router, so the stream keeps running across navigation. The
> assistant, directory detail routes and contact actions open their app routes;
> the shared header menu opens the dedicated `/menu` phone screen or a
> content-sized tablet/desktop dialog with the 17Labs contact card, report action
> and placeholder legal destinations; the legal links are centered in the shared
> menu content. Its content follows the session status:
> unauthenticated and loading sessions render the guest auth routes (`/register`,
> `/login`), while authenticated sessions hide them and render the accent
> `Mis negocios` / `My businesses` action that opens `/owner`, the legal links
> and a `Cerrar sesión` / `Sign out` plus `Eliminar cuenta` / `Delete account`
> row; sign-out closes the overlay and returns to `/`, while the
> account-deletion destination remains pending its route. The hamburger trigger stays
> unchanged and language/theme controls stay in the header; menu labels scale with the viewport and
> the phone header keeps 8 px above and 12 px below. On native tablets the
> `/assistant` route uses the shared wide composition from
> 768 px: sidebar search with the sponsored business list on the left and the
> chat panel on the right, while phones keep the full-width assistant screen
> with the search above the chat. On web the business detail renders its wide
> two-column layout from 768 px and
> the product detail its media-carousel/info split from the same breakpoint; the service
> detail reuses that split with a carousel of its matching work-entry photos, falling
> back to the business's first work photo or the store-icon placeholder when no work photo exists. The web
> shell is verified at 390×844, 1024×768 and 1440×900; the Android tablet build
> is verified headed on the Pixel Tablet emulator (landing, `/search`, assistant
> sidebar layout, business and product detail), and the phone shares the same
> components and is typechecked.

## Objective

Give the listener landing the designed composition for mobile, tablet and web
from one shared `@aqui-suena/ui` implementation: listen to a station, discover
sponsored businesses, and switch stations without leaving the page. Success =
the same shell renders at the three breakpoints, the player keeps playing while
the directory/carousel is used, and no station screen is introduced.

## Tech Stack

- Shared UI: React + Tamagui + React Native Web, `packages/ui`. `packages/config` imports the preset tokens, shorthands, fonts, media, settings and sizing piecewise and pins only the semantic interaction tokens and app-used base colors (background, hover/press/focus/active, border, outline, placeholder, shadow, color5/color11) so the preset theme catalog and palette ramps stay out of the web bundle and inline CSS. The landing imports the API client from domain subpaths (`client/core`, `client/ads`, `client/listener`, `client/support-status`) so route-specific Valibot schemas stay out of its initial JavaScript, and the tablet/desktop menu dialog is loaded on demand. The static export build also prunes unreferenced duplicated metadata image copies under `_next/static/media`.
- Data: `ads.carousel` (ranked sponsor inventory) and `listener.getStatus`.
- Playback: `packages/player` + the shared audio driver; the player dock is the
  only player surface.

## Layout

### Mobile (390×844) — `Main` / `Owner`

- Header: search icon button immediately left of the assistant icon button,
  language `ES`/`EN` pill, theme toggle, menu icon; on non-landing routes the
  back button is followed by the Aquí Suena brand-mark button that returns to
  the landing. The language pill opens a compact dropdown sized to
  its options (Español / English) with an active check. The search icon button
  pushes `/search` on native and web; playback is app-level, so opening the
  search never stops the stream. The theme toggle switches Noche/Brasa from
  every header except the compact assistant header and persists on the device.
  The shared header keeps the same designed 8 px top margin on every route that
  renders it at phone and tablet widths; the web wide header uses 0 to match the
  landing, and only the landing uses its own header.
- Search screen (`/search`): the shared header renders on phones, tablet and
  desktop, and below it the shared search field with a 300 ms debounce is the
  only row control on phones (no duplicate back control, no extra theme toggle
  beside the input); tablet and desktop keep the shared header above it too.
  The screen renders the persistent player dock through `PlayerDockLayout` +
  `PersistentPlayer`, with 12 px between the header and a top dock, a single
  12 px gap between dock and content, 8 px content top padding with the dock
  below, and shell bottom padding of 16 px on phones/tablet and 12 px on
  desktop. Desktop search content uses 24 px horizontal padding to align with
  the header and dock canvas margins. With an empty term it shows a two-column grid of the ten
  giros from the shared taxonomy, each label shrunk through the shared fitting
  helper against its measured width, adjusted by the system font scale, so it
  renders complete inside the button, and the persisted recent searches
  (AsyncStorage, same Nombre/Categoría rule). A category or a typed taxonomy label runs a category
  browse through `search.businesses` with an empty term; a free term runs the
  normal name/category/product search. The search state shows the filter chips,
  status line, result cards and the empty state with a clear action. The
  assistant CTA in the search results remains pending; the `/assistant` route
  itself ships.
- Report content (`/report`): the shared header renders above the report form
  on web and native. On phone layouts the shared header owns the back control,
  the screen has no duplicate back button or fixed title bar, and the
  "Reportar contenido" title sits at the top-left of the scrollable report
  options list; the list uses the shared hover/native scrollbar and a 12 px
  bottom margin separates it from the action buttons. The wide web layout keeps
  its own back + title row. Reason choices and action buttons stay shared. The
  persistent player dock renders through `PlayerDockLayout` + `PersistentPlayer`
  with the same spacing contract: 12 px header-to-dock gap and 12 px
  dock-to-content gap with the dock above, 8 px content top padding with the
  dock below, 16 px bottom padding on phone/tablet (plus the native safe-area
  inset) and 12 px on desktop. The web page constrains the shell to the same
  1440 px canvas as the shared header and dock.
- Assistant screen (`/assistant`): the shared header renders above the chat with
  back, the brand-mark button, search left of assistant, language and menu
  controls, without the theme toggle,
  and keeps the designed 8 px top margin; the conversation renders only its
  title row without a duplicate back control and no longer renders a theme toggle.
- Content: one ads card (flyer, open badge, navigation arrows, name, localized meta, CTA),
  starting 12 px below the header.
- Player dock: circular play/pause, status/listener line, station selector,
  move-player control. The dock is below the card by default; the move control
  flips it above the card and persists the position. The dock uses the same
  width as the carousel card (12 px side margins), sits 12 px below the card and
  keeps a 16 px bottom inset. When flipped above the card it keeps the same
  12 px gap below the header and the card starts 12 px below the dock, so the
  carousel margins do not grow with the position.
- Light theme (`Owner`) reuses the same layout with the dock above the card;
  the theme toggle is available in every header on web and native except the
  compact assistant header.

### Tablet (1024×768) — `TabletLanding`

- Header: brand lockup (logo mark + "Aquí Suena"), assistant pill, language pill, theme toggle, menu icon, with the design's 8 px top padding above the row.
- Left column (300 px): search field with a 300 ms debounce and a clear action,
  a chip for every taxonomy category plus open/delivery in a single horizontally
  scrollable row, "Negocios" list of unique sponsored businesses (initials
  logo block, full name, localized category chip and open/closed badge on one
  vertically centered row; the name shrinks its font size to fit the available
  width). With a term, the field queries `search.businesses` and
  replaces the sponsored list with the results: the name highlights the match,
  a product hit shows its name and price, and the subcategory label replaces the
  giro when present. The cards do not surface the business plan; paid plans only
  affect ranking and the status line. While the request is in flight the list
  shows skeleton cards that fill the results area instead of a "Buscando…" label;
  once settled, the status
  line uses the shared fitted-text sizing and reads "N negocios · <source> ·
  planes de pago primero", and an empty result shows "Sin resultados para «…»"
  with a clear action. The web result list and filter row use the shared scrollbar
  (hover on tablet/web, scroll on web mobile), and the native lists use the native
  scrollbar when they overflow; every scrollbar hides again when idle. An empty term
  restores the sponsored list; selecting a
  category chip with no term runs a directory category browse through
  `search.businesses` with an empty term, so categories without sponsored
  inventory still list their businesses. While the
  empty field is focused, a "Recientes" section lists the last five searches,
  newest first, deduplicated by case and accents. Each row shows a clock icon,
  the term and a "Nombre"/"Categoría" badge. The kind is recorded when the
  search runs: "Categoría" when the term equals a localized giro or
  subcategory label at that moment, otherwise "Nombre"; a later language
  change does not flip it. Entries stored before kinds existed derive the badge
  with the active language until they are searched again. Selecting a row fills
  the field and runs the search; clearing keeps the focus so the section comes
  back. The list persists in `localStorage` on web and AsyncStorage on native,
  and a denied store is ignored. Each card's category chip carries the theme
  color of its business type — food amber, beverages/auto parts/hardware/
  clothing blue, beauty/trades/professional violet, computing cyan; "other" and
  unknown values stay muted — with bright
  shades on Noche and deep shades on Brasa (additive `category*` tokens in the
  shared Tamagui config). The localized text stays on the chip, so color is a
  second cue, never the only one.
  The chips row and the business list scroll when they overflow; on web their
  scrollbars stay invisible until the pointer enters and hide as soon as it
  leaves. The web UI draws these scrollbars so the desktop webview hides them
  immediately. On web both lists also pan by pointer drag: the content follows
  the pointer from its first move and holds wherever the release lands, and
  the click that ends a real drag is swallowed so panning never selects a
  chip or card by accident (a plain tap still selects). The chips row maps
  the plain vertical mouse wheel onto its horizontal scroll (the browser
  only does this with Shift held); the vertical business list wheels
  natively. Native lists already drag on touch through their ScrollViews,
  so nothing is wired there.
- Right panel: flyer panel (330 px) with badge + navigation arrows, business name, meta,
  informational contact rows (phone, WhatsApp, address, schedule), "Ver negocio" (`trades` and
  `commerce` plans only), and WhatsApp/Get directions actions on web and desktop
  (Call only on native; web and desktop cannot place calls).
- Player dock at the bottom.

### Web (1440×900) — `WebLanding`

- Header: brand lockup (logo mark + "Aquí Suena"), assistant pill, language pill, theme toggle, menu button.
- Left column (380 px) and right panel scaled up (480 px flyer), same content as
  tablet. The theme toggle switches Noche/Brasa and persists on the device
  (localStorage on web, AsyncStorage on native).
  The player dock keeps a 12 px bottom margin. When moved above the
  carousel it keeps the same 12 px gap below the header, so its outer margins
  do not grow with the position; the content keeps its 20 px top gap when the
  dock is below.

## Data

- `AdsCarouselItem` carries `name`, `category`, `delivery`, `plan`, `opensAt`,
  `isOpen`, `phone`, `address`, `logoUrl` (signed logo URL or `null`), `hours`,
  and the flyer image. Category and
  opening-time strings are localized in the UI; the wide "Ver negocio" CTA is
  rendered only for `trades` and `commerce` plans. See `SPEC-ads-display.md`.
- The directory list deduplicates the ranked carousel entries by business id.
- `search.businesses` returns the visible directory results with the giro,
  subcategory, free-text category, plan, open state, logo URL, match source and
  the optional matched product; the sidebar consumes it only while the field
  has a term, and the category label match is resolved client-side. The mobile
  category grid sends an empty `q` with a category or subcategory and receives
  the visible businesses in that filter with `match: "category"`, ranked
  paid-first.
- The wide contact panel formats weekly hours into a compact 12-hour range
  (`Lun–Sáb 9:00 AM – 5:00 PM`) with `formatSchedule`.
- The player keeps audio running while the carousel advances, filters change, or
  the station sheet opens.
- Playback state (the audio element, status and active URL) lives in a provider
  above the router on both apps, so navigating to `/search`, `/report` and back
  never stops or restarts the stream. Every route that renders the persistent
  dock, including `/search` and `/report`, mounts `PersistentPlayer`, so a direct
  route load has the same player controls and autoplay/blocked behavior as the
  landing. The transient `/auth/callback` route renders no dock and therefore
  does not activate playback while OAuth resolves.
- Moving the dock changes the layout order without remounting the player, so
  playback never restarts as a second audio element.
- On every non-landing screen that renders the persistent dock, including
  `/search` and `/report`, the shared
  dock layout owns the vertical spacing: with the dock above, it leaves a 12 px
  gap below the shared header and a single 12 px gap before the content; with
  the dock below, the designed content top padding (8 px on compact phone
  views, 12/20 px on wide views) applies above the content and 12 px separates
  content and dock. Bottom margins stay 12 px on wide screens and 16 px on
  tablet/mobile plus the native safe-area inset, and the phone menu keeps its
  12 px header-bottom spacing, so no screen duplicates or drops the dock
  margins.

## Performance (web landing)

- The static landing embeds an inline bootstrap that runs only on `/`:
  it starts `ads.carousel` and prefetches the first flyer on viewports at
  least 768 px wide before the client bundle hydrates; mobile viewports skip
  that full-size preload so it never competes with the same-origin preview
  image for LCP, while the carousel request still starts. The carousel query
  consumes that payload once; a failed or invalid payload falls back to a
  normal request, so the ads endpoint is not fetched twice. The web
  `QueryClient` defaults to a 30 s stale time with no refetch on window focus;
  the carousel keeps build-time initial data fresh for 60 s and the listener
  status for 15 s.
- Static exports with an absolute `NEXT_PUBLIC_API_BASE_URL` also generate a
  same-origin preview of the first flyer at build time
  (`scripts/generate-landing-preview.mjs`): it fetches `ads.carousel` and the
  first image, scales it to 480 px as WebP (JPEG fallback) under
  `public/landing-preview.*`, and writes a manifest the page reads. The page
  turns the manifest into the preview image plus the first ad as initial data
  (its `imageUrl` points at the same-origin preview), renders the preview
  image inside the SSR flyer and React preloads it from the document head
  (`fetchpriority="high"`), so LCP does not wait for JavaScript, the API round
  trip or the full-resolution upload; the generated public image and manifest
  are removed after the build copies them into the static export. A missing
  configuration, network error or encoder failure logs the reason, skips
  generation and keeps the runtime bootstrap as the source of truth.
  `_headers` gives `landing-preview.webp` and `landing-preview.jpg` a one-day
  browser cache.
- Static exports render the landing shell server-side in two responsive
  wrappers (`.landing-static-shell--mobile` with the real mobile landing built
  from the manifest initial ad, and `--desktop` with the desktop/tablet
  skeleton). CSS shows one per breakpoint; initial client rendering matches
  the server media snapshot and `PlayerLanding` keeps the wrappers after mount,
  so mobile reuses the hydrated DOM without flicker and desktop swaps the
  skeleton for the wide layout with CLS 0. `OptimizedImage` keeps priority
  images visible from SSR (`opacity: 1`) so the static carousel flyer paints
  without JavaScript. Native and non-static builds keep the single skeleton
  gate (`NEXT_PUBLIC_LANDING_STATIC_SHELL` is `1` only for static exports).
  The tablet/web sidebar and its search stack load in a separate chunk behind
  `Suspense` with a dimensions-matching skeleton fallback, so the mobile
  landing never requests it. Spanish ships with the shell; the English
  dictionary is a separate chunk loaded on demand when the resolved locale is
  English, and the sidebar's business cards are memoized with a stable select
  callback so parent re-renders do not re-render every card.
- For static exports with the preview manifest, `scripts/defer-landing-hydration.mjs`
  rewrites `out/index.html`: the Next external scripts and the inline
  RSC/Turbopack payload scripts are removed from the initial execution path
  and a small inline loader owns them. Desktop/tablet injects the inline
  payloads and chunks on `DOMContentLoaded`; mobile injects them on the first
  gesture (`pointerdown`, `keydown`, `touchstart`, `wheel`) or after a 5 s
  fallback. While hydration is pending, the loader captures the first click
  (preventing default) and replays a click at the same element or coordinates
  after `HomeClient` sets `window.__AQUI_SUENA_HYDRATED__` and dispatches
  `aqui-suena:hydrated`; mobile therefore executes no app JavaScript before
  interaction and Lighthouse counts TBT 0. The loader is a no-op outside static
  exports. The post-build chain (`scripts/web-build.mjs`) runs `next build`,
  the export pruner and the deferral and always removes the generated preview
  artifacts in a `finally`, so a failed build leaves no stale preview; the
  pruner resolves root metadata images whose names contain several dots. A
  static export without the preview manifest, or with Next script tags that
  the deferral cannot extract, fails the build instead of shipping un-deferred
  chunks. The web shell imports `@tauri-apps/api/event` only inside Tauri.
- The root layout emits plain and anonymous-CORS preconnect hints for the API
  origin whenever `NEXT_PUBLIC_API_BASE_URL` is absolute, and the API origin
  stays unchanged for the client query and full-resolution media.
- The first flyer is marked with `fetchpriority="high"`; the carousel no longer
  issues an explicit full-size prefetch for its neighbors.
- The web shell imports shared UI modules through their package subpaths, so
  route-specific panels (assistant, search, support chat, business, product and
  service detail) stay out of the landing's first-load graph. `Providers` and
  `useMenuAuthActions` import `auth/auth-session` directly so auth screens and
  OAuth helpers stay out of the initial chunk; the Supabase auth client loads
  on the first user gesture on public routes and immediately on auth/owner
  routes.
- The web language button renders its own inline dropdown (outside pointer
  dismissal and Escape close) instead of a Tamagui Popover; native keeps the
  Popover implementation through `language-button.native.tsx`. The fullscreen
  flyer lightbox is loaded on demand when the flyer opens.
- Registration navigation helpers (`business-registration/routes.ts`) carry no
  validation imports; `businessRegistrationResumePath` lives in
  `step-navigation.ts`, keeping the back-path helpers used by the shared shell
  lightweight.
- The boot splash styles bundle into the app stylesheet instead of a separate
  render-blocking stylesheet request. `public/_headers` sets immutable cache
  headers for `/_next/static/*` and a one-day cache for test streams and root
  icons.
- The shell exposes one `<main>` landmark on every route. The language button
  keeps its visible `ES`/`EN` label and names it in the accessible label
  (`Idioma: ES. Cambiar idioma` / `Language: EN. Change language`).
- The approved 5 s carousel auto-advance is unchanged. The preview flyer is
  painted from the static HTML and preloaded before hydration, which keeps
  Lighthouse LCP measured before the rotation renews candidates.
- Lighthouse 13.9.1 on the served static export (staging API, brotli/gzip and
  `_headers` cache rules) reaches 100 in Performance, Accessibility, Best
  Practices and SEO on mobile and desktop. Keep the Lighthouse check and
  budgets in `CONSTRAINTS.md` green on every landing, shared UI, web build or
  asset change; the static shell, preview manifest and deferred-hydration
  loader are part of the performance contract, not optional extras.

## i18n

Search (placeholder, clear, result count, match source, paid-first, empty and
product labels, recent searches and their Nombre/Categoría badges, categories
and back), assistant, language, menu, theme, my businesses, businesses, filters,
contact labels, call/WhatsApp/directions, weekdays, and the existing
carousel labels ship in `es` and `en` with key parity. The language button's
accessible name includes the visible locale and the localized language label.
The landing no longer renders the privacy/terms/report footer; report content
lives at `/report`, while privacy and terms remain placeholders until those
screens ship.

## Interactions

- Working: language menu (the ES/EN pill opens a dropdown listing Español and
  English, with the active check), theme toggle + persistence on web and native
  (sun while Noche is active, moon while Brasa is), the mobile brand-mark button
  and the tablet/web brand lockup returning to the landing on non-landing routes,
  the search icon sitting immediately left of the assistant in every mobile
  header, directory
  filters, the tablet/web sidebar search (debounce, filters, status, empty
  state), recent searches (focus, select, clear, local persistence), the mobile
  search screen (`/search`: shared header on every breakpoint, shared search
  field without a duplicate back control, categories, recents, filters, results,
  empty state and persistent dock; routed on native and web, with playback
  surviving the navigation), report content (`/report`: shared header,
  persistent dock and spacing contract on web, desktop/Tauri and native), the header
  menu (phones navigate to `/menu` with the menu card and player dock and
  the header's 8 px top and 12 px bottom spacing;
  tablet/desktop open the tablet-designed 400 px dialog with backdrop, close,
  Escape and backdrop dismissal; report content navigates to `/report`; the
  menu places the 17Labs card, with its email/WhatsApp/phone contacts, above
  the action buttons on phones and in the dialog; the card is content-sized,
  the dialog is content-sized instead of full height, and on phones the player
  dock and the card share the same width; the card carries the splash's
  animated terminal mark in the design's per-theme logo colors;
  the menu content follows `useAuthSession().status` through the shared
  `useMenuAuthActions`/`MenuContent` contract: unauthenticated and loading
  sessions show the guest actions, while authenticated sessions hide `Tengo un
  negocio` and `Iniciar sesión` and show the accent `Mis negocios` / `My
  businesses` action, the legal links, and a row pairing `Cerrar sesión` /
  `Sign out` (wired to `signOut()` before closing and navigating to `/`) with
  `Eliminar cuenta` / `Delete account`; `onMyBusinesses` navigates to `/owner`
  on every web and mobile entry point, while `onDeleteAccount` keeps its
  destination pending until the account-deletion screen exists;
  menu labels and the account-button hints use the shared fitted text and the
  whole menu text and 17Labs mark scale down with the viewport below the
  390 px reference width; the legal links are centered in the shared menu
  content; language/theme stay in the header),
  carousel
  auto-advance, arrows and drag, station selector, play/pause, move-player
  control, the assistant route, business cards and the carousel "Ver negocio"
  CTA opening the business detail on web (phone, tablet and wide layouts) and
  native, the card contact rows as informational data, and WhatsApp/Get
  directions opening the system handlers on every platform (Call only on
  native). Search, sponsored-list and detail loads render skeletons that fill
  the component footprint instead of loading labels; the assistant renders its
  chat panel/screen and sidebar skeletons while the route shell resolves, while
  restored history loads and while a reply is pending, and the `/assistant`,
  `/business`, `/product`, `/service` and business list routes use those
  skeletons as their static and Suspense route fallbacks; on web the landing
  carousel card, detail routes and assistant frame size their skeletons with CSS
  media queries so the first paint matches the current viewport before
  hydration; skeleton boxes cap width to their container, the carousel skeleton mirrors the real flyer layout at every
  breakpoint from shared responsive props (a full-bleed flexible flyer over a
  padded natural-height details block on phones, and the 330/480 px flyer beside
  a flexible 24 px-padded details panel on tablet and wide layouts), and list
  skeletons (landing sidebar, search and assistant results) render only the
  cards that fit the current viewport height so they never spill outside their
  containers on short screens. The first web paint uses
  the same shell footprint (CSS-responsive 390/1440 width), a neutral header
  placeholder and a full-height landing skeleton, so refreshing never flashes
  the mobile header or leaves the dock skeleton under it.
- Inert: the signed-in `Eliminar cuenta` menu action renders without a
  destination route yet; `Mis negocios` opens `/owner`. The menu's "Aviso de
  privacidad" and "Términos y condiciones" destinations render in the menu but
  have no route yet. "Tengo un negocio" and
  "Iniciar sesión" navigate to `/register` and `/login`, `Cerrar sesión` /
  `Sign out` signs out and returns to `/`, and report content navigates to
  `/report`. The legal footer (privacy, terms and report) was removed from the
  landing; report content stays reachable from the business detail, while
  privacy and terms remain placeholders.

## Non-goals

- No station screens: the player switches stations in place.
- No owner portal in this shell.
- No system-following theme yet; the manual toggle in every header is the current control.

## Testing

- Unit: header/sidebar/contact rendering (including the mobile brand-mark
  button and search-left-of-assistant ordering), schedule formatting, theme
  persistence and the shared theme toggle, recent search storage/classification and sidebar focus/select/
  clear behavior, the mobile search screen (categories, recents, results, empty,
  persistent dock and no duplicate back control), the report content screen
  (persistent dock and captured actions), mobile app header compact search
  visibility and theme toggle, web compact search/report header visibility,
  app-level playback activation and continuity across a consumer remount, the
  category-label resolver and the shared status line, the shared menu content
  in guest and authenticated states (including the signed-in `Mis negocios`
  action, paired sign-out and delete-account actions, guest absence of those
  actions and absence of language/theme rows),
  the shared menu auth actions and session-state hook (including sign-out close
  and home navigation ordering), centered menu legal links, the web and mobile
  menu shell adapters (dialog and phone menu), the menu dialog and screen, the
  menu controller and scale, existing player/carousel suites.
- E2E: 390×844 mobile shell, the mobile search route (open, query, back and
  browser back, playback continuity, direct `/search` persistent dock and
  playback), the phone `/menu` route and the tablet/desktop dialog (content-sized, Escape
  and backdrop close, report navigation, equal player/card width), 1024×768
  two-column shell, 1440×900 web shell, theme toggle + reload persistence, one
  `<main>` landmark on the landing and on a non-landing route, the `route-chrome`
  suite covering shared header and dock presence plus top/bottom spacing
  geometry on `/search` and `/report` at 390×844, 1024×768 and 1440×900, and
  report playback continuity, and the existing player/splash specs.
- E2E against the static export (`apps/web/playwright.static.config.ts`,
  `apps/web/e2e-static/landing-deferral.spec.ts`): the build runs with
  `STATIC_EXPORT=1` and `scripts/serve-static-export.mjs` serves `apps/web/out`
  with gzip and the `_headers` cache rules, because `next start` never applies
  the deferral transform. On mobile the spec asserts zero `/_next/static/chunks/*.js`
  requests and no hydration marker before the first gesture, that a gesture
  loads the chunks and sets `window.__AQUI_SUENA_HYDRATED__`, that the 5 s
  fallback hydrates without a gesture, and that the first tap (the header theme
  toggle) is replayed once hydration lands; on desktop it asserts hydration on
  `DOMContentLoaded` with no gesture. The JSDOM loader test stays in
  `apps/web/app/landing-deferral.test.mjs`.
