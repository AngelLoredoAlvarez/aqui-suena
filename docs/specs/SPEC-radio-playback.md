# Spec: radio-playback (MVP) — Aquí Suena by 17Labs

> **Status: implemented (2026-11-16).** Autoplay, fallback, status, the three-channel harness and the responsive composition ship on web, mobile and desktop; see `README.md` (Status).

## Objective

Aquí Suena (developed by 17Labs) plays a safe test-stations harness on web and native with autoplay on app open, play/pause, status indication, and basic metadata. The harness is exactly 3 self-hosted dev channels (aqui-suena-pop, aqui-suena-focus, aqui-suena-night; see Dev channels below) plus optional indie streams used only with prior written permission. The client connects directly to operator URLs: no proxying, re-serving, caching, or transcoding. A proof file tracks the harness itself (this table plus the generation approach); no license entries are needed while all channels are synthesized and owned. User: a listener who opens the app and hears audio without pressing play on first visit ("listen and discover shops"). Success = audio starts automatically with fallback if a mirror fails or autoplay is blocked.

## Tech Stack

- Web: React + Next.js (App Router) + React Native Web (shared components)
- Native: React Native + Expo (managed)
- Navigation: none today — no station screens by product decision; the player switches stations in place on the landing `/`. Navigation is deferred until a future module needs route screens; routes live in the apps (Expo Router on mobile, Next App Router on web), with no shared navigation package.
- UI: Tamagui (universal components, styling, tokens + themes for Next.js + Expo + React Native Web)
- Data: tRPC + TanStack Query (server state, cache, retry)
- DB: Drizzle + SQLite/D1 (metadata / listen sessions only in this module, no audio)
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

## Project Structure

```
apps/
  web/            → Next.js App Router (routes, player view)
  mobile/         → Expo Router (player view, same route names as web)
  desktop/        → Tauri shell wrapping the web static export
packages/
  player/         → shared playback logic (STREAM_FALLBACK_URLS, describeMediaError, usePlayer hook)
  ui/             → Tamagui-based PlayerCard, station selector, ads carousel, i18n (tokens + themes)
  config/         → tamagui.config (tokens, themes, fonts, media)
  api/            → tRPC routers (e.g. listener.getStatus) + the HTTP server / Worker
  db/             → Drizzle schema (test-stations harness catalog + listen_sessions; see catalog table below, no audio stored)
```

Routes:

```
/ (landing) → player + ads carousel on web and native, from shared code.
/player/*   → does not exist by product decision: the player switches
               stations in place, never by navigating to station screens.
```

### Responsive composition (tablet and desktop)

- The design's wide layout (section 09 tablet 1024×768, section 11 web
  1440×900) is a bottom dock bar, not a stretched mobile column.
- Below the Tamagui `md` breakpoint (< 768px) the landing keeps the 390px
  mobile canvas: stacked centered header, dock pinned above the fold.
- From `md` up the landing caps at the 1440px canvas with 24px side padding,
  the header becomes a row (title left, locale switcher right), and the player
  is the same horizontal dock bar in normal flow at the end of the column:
  playback action left, a flexible status area with the station selector below
  the status text, and, on web, a 44px move button at the far right. The same
  horizontal dock is used below `md` as well.
- The station selector is a full-bleed sheet with a dimming backdrop below
  `md`; from `md` up it is a 480px popover anchored to the dock's right edge
  that floats above the dock without reflowing the page. The popover
  container is pointer-transparent; only the card itself handles presses, so
  outside clicks — including side margins — reach the transparent backdrop and
  close the popover. Wide keeps a transparent full-viewport click-catcher and
  drops the drag handle.
- **Station sheet visual spec (mobile, matching EstacionesSheet design):**
  - Card: `bg="surface"`, `borderColor="borderColor"`, `borderWidth={1}`, `rounded={24}`, `p={4}`, `gap={3}`.
  - Drag handle (mobile only): `width={40}`, `height={4}`, `rounded={999}`, `bg="muted"`.
  - Title: `fontSize="6"` (18px), `fontWeight="700"`, `color="text"`.
  - Station row: `height={56}`, `minH={56}`, `paddingInline={12}`, `paddingBlock={0}`, `rounded={16}`, `borderWidth={0}`.
    - Active: `bg="surface2"`, dot `bg="ok"` (green), checkmark `✓` color `accent`.
    - Inactive: `bg="transparent"`, dot `bg="borderColor"` (grey).
    - Live badge: `fontSize="3"` (13px), `color="muted"`.
  - Max height: `320px` with scroll.
- The dock's playback action is the design's 64px circular `.pb` button with
  a 24px icon (pause/play/loading), using the theme's primary/onPrimary
  colors, not a text button.
- The two-column business directory (380px list + 480px flyer/detail) is out
  of scope here; it belongs to the `business-directory` feature.

## Catalog (safe test-stations harness)

`stations` rows carry:

```
id               → stable slug, never frequency-only
name             → display name of the virtual test station
locality         → always TEST
band             → test harness band label (e.g. TEST)
streamUrl        → operator URL, nullable
streamStatus     → verified | unverified | not_found
streamSourceUrl  → primary page where the URL was observed
verifiedAt       → timestamp of that observation (only when observed on the primary page)
licenseType      → CC0 | CC-BY | CC-BY-SA | written-permission
operator         → stream operator
officialSite     → operator official site
permissionStatus → pending | granted | link-only
confidence       → verification confidence
notes            → free-form notes
```

Seed rule: only rows with `streamStatus=verified` AND (`licenseType` commercially allowed for app streaming OR `permissionStatus=granted` with written proof) are playable in-app. Everything else renders as a link-out or an honest empty state. Proof file per station: terms PDF + capture date, per-track license URLs, permission email where applicable.

Explicitly forbidden: embedding SomaFM, Radio Paradise, NCS, Nightride, or any commercial catalogue without signed written permission; aggregator-scraped URLs; invented URLs. Technical accessibility of a stream URL is not a license. Proxying, re-serving, caching, or transcoding third-party streams is forbidden. Link-out is the lowest-risk fallback.

### Dev channels (exactly 3)

| id               | Content                                                                     | URL (dev)                          | License                                     |
| ---------------- | --------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------- |
| aqui-suena-pop   | Upbeat synthesized loop (major arpeggio motif, ffmpeg-only)                 | /test-streams/aqui-suena-pop.m4a   | Owned (ffmpeg synthesis, no license needed) |
| aqui-suena-focus | Synthesized station-ID jingle (three-tone 1-2-3 sine motif, ~2s, no speech) | /test-streams/aqui-suena-focus.m4a | Owned (ffmpeg synthesis, no license needed) |
| aqui-suena-night | Chill synthesized loop (low major motif, ffmpeg-only)                       | /test-streams/aqui-suena-night.m4a | Owned (ffmpeg synthesis, no license needed) |

Binary state: the M4A/AAC files are **temporary placeholders** and are gitignored — synthesized with ffmpeg only using the native AAC encoder (`-c:a aac`) and never committed. They exist only until real radio stations with written permission are available; at that point these fixtures, the generator and this dev harness are removed. Each fixture is a 60 s mono 64 kbps AAC stream (~0.5 MB) to keep the temporary audio payload bounded. MP3 output is unsupported on minimal ffmpeg builds without libmp3lame (encoder not found), so AAC is required for browser + Expo compatibility. CC-track loops may replace pop/night later, with per-track license URLs recorded in the proof file. Only the generation approach and this table are versioned. No recording, no downloads, and no TTS engine required.
Streaming layout: fixtures carry the `moov` atom at the start (`ffmpeg -movflags +faststart`) so browsers can start range/progressive playback without downloading the full file. `node scripts/generate-test-streams.mjs` generates missing fixtures or remuxes existing ones in place (idempotent; `--force` regenerates); `pnpm --filter web dev` and `pnpm --filter web build` run it automatically, covering local development and Workers Builds deploys.
Serving: web dev serves the files from Next `public/` (`apps/web/public/test-streams/`) same-origin (`http://localhost:3000/test-streams/<file>.m4a`). Mobile uses `EXPO_PUBLIC_STREAM_BASE_URL`, never hardcoded. Packaged desktop builds bake `NEXT_PUBLIC_STREAM_BASE_URL` (default staging web Worker) and consume the same deployed fixtures as mobile; `scripts/build-desktop-web.mjs` strips local `.m4a` files from the Tauri export so they are not bundled. In dev, desktop uses the same-origin web dev server. Switching channels pauses the previous station before starting the new one, so two streams never overlap.
Prod rule unchanged: production plays only real stations with prior written permission; this 3-channel harness is throwaway dev tooling and never ships to prod.

## Code Style

Functional components, hooks, `kebab-case` for files, `PascalCase` for components. One real snippet beats three paragraphs:

```tsx
// packages/ui/src/player-card.tsx
import { Button, Text, YStack } from "tamagui";
import { usePlayer } from "@aqui-suena/player";

export function PlayerCard({
  urls,
  stations,
  onSelectStation,
}: {
  urls: string[];
  stations: { id: string; name: string; locality: string }[];
  onSelectStation: (stationId: string) => void;
}) {
  // Catalog is a safe test harness only: self-hosted synthesized loops
  // plus written-permission indie streams. Never invent stream URLs,
  // never scrape aggregators, never embed third-party catalogues
  // (SomaFM, Radio Paradise, NCS, Nightride) without signed permission.
  const { status, play, resume } = usePlayer({ urls, autoplay: true }); // mirror1 → mirror2 → mirror3, autostart on mount
  // status: 'idle' | 'loading' | 'playing' | 'blocked' | 'error'
  // 'blocked' = browser autoplay policy rejected audible autoplay; render one-tap resume.
  return (
    <YStack gap="$3" padding="$4">
      <Text>Status: {status}</Text>
      {status === "blocked" ? <Button onPress={resume}>Tap to enable sound</Button> : null}
      <Button onPress={play}>Play</Button>
      {stations.map((station) => (
        <Button key={station.id} onPress={() => onSelectStation(station.id)}>
          {station.name}
        </Button>
      ))}
    </YStack>
  );
}
// Station switching happens in place via the selector; there are no station
// screens and no router imports in shared code by product decision.
// Always attempt audible autoplay on mount; first visit must not require pressing play. Only the browser-blocked case renders a single resume tap.
```

Conventions: zod-validated inputs in tRPC, media errors mapped via `describeMediaError`, no unjustified `any`. Shared components must use Tamagui primitives + tokens, never `next/link`, `next/router`, raw `div`, or `View` with inline web-only CSS inside `packages/ui`.

## Testing Strategy

- Framework: Vitest + Testing Library (web), Jest + Expo test (native), headed Playwright for audio e2e (headless hosts often return 403).
- Locations: `*.test.ts(x)` next to code, e2e in `apps/web/e2e/player.spec.ts`.
- Coverage: 80% in `packages/player`, 100% in fallback + error mapping.
- Levels: unit (fallback picker, error mapper, autoplay-blocked mapper) → integration (tRPC + Query) → headed e2e (autoplay audible <5s when allowed, one-tap resume when blocked, no sustained 403) → navigation (landing `/` renders the shared player on web + native) → visual (Tamagui card renders on web + native with same tokens).

## Boundaries

- Always: attempt audible autoplay on app open / first visit with no manual play required, exercise mirror fallback, render status/error/blocked, run `typecheck + lint + test` before commit, validate inputs with zod, use Tamagui primitives + tokens in shared code, keep router imports out of shared code (apps wire navigation with their own routers).
- Ask first: add a native dependency (expo-audio / track-player), change DB schema, add a new permanent stream, upgrade Expo Router / Tamagui major, add a custom Tamagui theme or font.
- Never: commit secrets/signed URLs, require manual play on first visit, delete failing fallback tests without approval, run audio e2e headless against third-party stream hosts, import `next/link` or `next/router` inside `packages/ui`, use raw `div` / RN `View` with web-only CSS inside `packages/ui` bypassing Tamagui tokens, embed SomaFM / Radio Paradise / NCS / Nightride or any commercial catalogue without signed written permission, use aggregator-scraped URLs, invent stream URLs, proxy/re-serve/cache/transcode third-party streams.
- Known limitation (Android): the media notification may show an inert "previous" button and a progress bar for finite dev assets even though `LOCK_SCREEN_OPTIONS` sets `showPreviousTrack: false` and `isLiveStream: true`. This is an expo-audio/Android platform limitation; on production live streams (no finite duration) the progress bar is hidden. No action required — cosmetic, dev-only.

## Success Criteria

- Web: open `/` (landing) on first visit → audible autoplay attempted on mount, audible in <5s in headed Chrome when allowed, `status=playing`, active URL logged, no manual play required; pause/resume works.
- Web blocked: when the browser rejects audible autoplay (`NotAllowedError`), `status=blocked` with a single "Tap to enable sound" resume that starts the same stream; no full play flow required.
- Native (Expo Go): open app → autoplay audible in <5s, pause/resume works, background does not crash.
- Fallback: if the primary mirror returns 403/timeout, it switches to the next one unattended and logs it.
- Human error: `MEDIA_ERR_SRC_NOT_SUPPORTED (code 4)` renders as "Signal unavailable, trying mirror…" not a stacktrace.
- Navigation: landing `/` renders the shared player on web and native; the selector lists test-harness stations only and switching happens in place via the card selector, never via station screens.
- Empty catalog: with no verified playable stations the selector renders an honest empty message (no fake entries, no invented URLs); unverified or permission-pending entries render as link-out.
- Persistence: player shell persists across all routes and sheets; opening a listing, carousel card, or owner link never pauses or unmounts audio. Dock position (`top` | `bottom`) is user-selectable and persisted.
- UI: `PlayerCard` renders with Tamagui on web and native from the same code, themes/tokens apply, no web-only CSS leak.
- Responsive: at 1440×900 the dock spans the canvas (24px side margins) and the station selector stays ≤480px at the dock's right edge; at 390 the mobile column is unchanged; no horizontal scroll at 390/768/1024/1440.
- tRPC `listener.getStatus` resolves `stationId` against the station catalog and returns 200 with `{ station, activeUrl, listeners }`; an unknown station answers `NOT_FOUND`. `listeners` is a deterministic simulated count per station (slow drift, no feature flag and no database writes) until a real listener source exists.

## Open Questions

- Do CC-track loops ever replace the synthesized pop/night motifs? (optional upgrade only; needs per-track license URLs and proof files)
- Which indie operators, if any, grant written permission for in-app test streams? (link-out is the default until `permissionStatus=granted`)
- Live metadata per test station (artist/track via Icecast JSON or just "Live" label)?
- Fallback order across harness stations (per-station mirrors first, then next station, or fixed global order)?
- Is `expo-audio` background enough for MVP, or is track-player required from day one?
- Expo Router version pin and Next.js App Router as canonical (Pages Router excluded)?
- Tamagui compiler enabled from day one? Which themes, tokens, and fonts are canonical?
- Autoplay policy: audible-first attempt with `NotAllowedError` → `blocked` resume tap, or muted probe first? iOS silent-switch and Media Engagement Index expectations?
