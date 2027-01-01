# Spec: radio-spots — Aquí Suena (by 17Labs)

> **Status: upload view slice implemented (2026-12-31), uncommitted.** Comercios & Catálogo only: Comunidad and Oficios & Servicios keep the blocked state. `ENTITLEMENTS.commerce.spotEligible` is true and the `spotsUpload` feature flag (`SPOTS_UPLOAD_ENABLED`) is enabled for local dev through the top-level Wrangler vars and enabled in staging; Flagship key `spotsUpload` takes precedence at runtime. The `/owner/spots` view covers empty, blocked, ready, uploading, error and load-error states with local MP3 selection, 30-second/5 MB validation and local preview. R2 persistence, `spots`/`spot_plays` tables, schedule rotation and the product-list spot card remain pending. See `SPEC-memberships.md`.

## Objective

V1: recorded sponsor spots for Comercios & Catálogo members rotated automatically every 4 songs (backend-tunable). The owner uploads audio; the system schedules and logs plays. Users: owners supply audio; listeners hear it inline. Success = paid spots air reliably and provably.

Future (V2, no design): announcer console with a Comercios & Catálogo request queue for live mentions.

## Current implementation slice (2026-12-31)

- `spots.status` protected tRPC query returns `{ enabled, eligible }`: `enabled` reads the `spotsUpload` flag fail-closed (flag missing or failing returns false) and `eligible` reads `ENTITLEMENTS[resolvePlan(activeSubscription)].spotEligible` (true only for Comercios & Catálogo). `media.presignUpload`/`media.confirm` reject `spot-audio` while the flag is off, so staging follows the same flag gate with the entitlement on.
- Shared `SpotUploadScreen` under `packages/ui/src/spots` renders the designed `Tu spot de audio` states on mobile, tablet and web: empty with ownership declaration and "Subir spot", blocked for ineligible plans with "Ver planes", ready with preview play/pause, replace/delete, frequency note, active switch and "Guardar spot", uploading with progress, normalization note and legal links, upload error with retry, and a status load-error retry state. All copy ships in es/en and reuses the shared ownership card, switch, continue button and fitted text/layout primitives. Audio preview stays ephemeral and none of the actions persist to the backend yet.
- `useSpotUploadSession` owns the pure upload state machine (`spot-upload-state.ts`), ownership gating, retry semantics and the `spot-audio.ts` validation (MP3 MIME, 5 MB size, 30 s duration, duration formatting). Platform adapters pick audio with a web file input (`HTMLAudioElement` metadata/preview) or `expo-document-picker` on native (`expo-audio` preview).
- Web and mobile routes `/owner/spots` (shared route entry `ownerRoutes.spots`) wait for the authenticated session, require the feature flag (disabled redirects to `/owner`), show the blocked state for ineligible plans and otherwise run the local upload view flow.
- The registration flow gets its own `Spot` step tab between the catalog tab (Productos / Servicios / Asesoría) and the `Publicar` tab when the `spotsUpload` flag is enabled and a paid plan is selected. `businessRegistrationStepTabs({ spotEnabled, catalog })` inserts the tab targeting `/owner/register/spot`, enabled only after the catalog step is completed (at least one product, service or work entry for the selected plan) and after the flyer step; Spot remains optional and the Publish tab unlocks after the required catalog step (`SPEC-registration-publish.md`); all registration routes read the flag through `useBusinessRegistrationSpotTab`. The shared `BusinessSpotScreen` renders the `Tu spot de audio` heading and `SpotCaptureSection` (`business-section-spot`) with ownership declaration, local picker, 30 s/5 MB/MP3 validation, preview, replace/delete and error/retry states. Web and mobile expose `/owner/register/spot`; incomplete prerequisites redirect through the catalog guard (to Flyer when the flyer is incomplete, or to the matching catalog root when the catalog is incomplete), and a disabled flag or status failure redirects to the matching catalog root.

## Owner preview

After uploading a spot, the owner must be able to listen to it before saving or
attaching it to a business. The preview uses the signed read from the media
pipeline (`media.signedUrl` on the confirmed `spot-audio` row), never the raw R2
key and never a server proxy. On native, use `expo-audio` (already a dependency
and shared with the player); on web/Tauri, use `HTMLAudioElement` with
`preload="metadata"`. Reuse one audio instance, stop playback when the preview
closes and do not transcode: the 30-second MP3 limit is enforced at `confirm`.
The preview is owner-only; it does not schedule, rotate or log listener airings.
A waveform (`wavesurfer.js`, web only) is optional and not required for V1.

## Tech Stack

- Web: playback via HTMLAudio queue with spot injection
- Native: `expo-audio` queue with spot injection
- Navigation: n/a (audio-only; management in `/owner/spots`)
- UI: Tamagui (upload + schedule list in owner portal)
- Data: tRPC + TanStack Query (`spots.upload`, `spots.schedule`, `spots.plays`)
- DB: Drizzle + SQLite/D1 (`spots`, `spot_plays`)
- Storage: Cloudflare R2 for spot audio (max 30s MP3, loudness normalized at upload — see SPEC-media-storage)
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
packages/api/src/routers/spots.ts     → upload / schedule / plays (+ reactive takedown)
packages/player/src/spot-queue.ts     → every-X-songs injection + play logging
apps/web/app/owner/spots/page.tsx     → owner spot management
```

## Code Style

Scheduling as pure, testable policy:

```tsx
// packages/player/src/spot-queue.ts
export function nextSpot(opts: { songsSinceSpot: number; every: number; eligible: string[] }) {
  if (opts.songsSinceSpot < opts.every || opts.eligible.length === 0) return null;
  return opts.eligible[opts.songsSinceSpot % opts.eligible.length];
}
```

Conventions: only Comercios & Catálogo eligibility schedules spots; every play logs `{ spotId, at, platform }`; loudness normalized at upload.

## Testing Strategy

- Framework: Vitest for queue/schedule; headed playback test for injection.
- Locations: `packages/ui/src/spots/*.test.{ts,tsx}`, `apps/web/app/spot-media.test.ts`, `apps/web/app/owner-register-spot.test.tsx` and `apps/mobile/test/app/owner-register-spot-route.test.tsx`.
- Coverage: upload validation, capture state and route guards. Queue/rotation unit tests (`packages/player/src/spot-queue.test.ts`) and the Playwright spot playback spec (`apps/web/e2e/spots.spec.ts`) land with the rotation work still pending per the status above.

## Boundaries

- Always: gate by Comercios & Catálogo eligibility, log every airing, cap spots at 30s MP3 (upload-only, auto-approved with reactive takedowns on reports), normalize loudness, run `typecheck + lint + test` before commit.
- Ask first: change rotation cadence, auto-produce spots with TTS.
- Never: air free-tier spots, interrupt a spot with fallback switching mid-play, lose a play log.

## Success Criteria

- Eligible spot airs every 4 songs (±1, backend-tunable) on web and native from the same queue.
- Each airing creates a `spot_plays` row queryable by the owner.
- Ineligible uploads are rejected with typed `UPGRADE_REQUIRED`.
- Spot handoff never stops the underlying stream session.

## Open Questions

- V2 announcer-console design (Comercios & Catálogo request queue)?
