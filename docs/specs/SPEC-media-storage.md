# Spec: media-storage — Aquí Suena (by 17Labs)

> **Status: partial (2026-11-24).** Backend complete: `ObjectStorage` port, `R2ObjectStorage` presigned uploads, D1 media repository, `media` router and explicit `503` when unconfigured; the flow (presign → direct R2 upload → `confirm` → `delete`) is verified end to end on staging. The D1 foundation for owner media landed: `media.business_id` (nullable, FK to `businesses`, no cascade) and a unique index on `media.r2_key` (migration `0014_little_shadowcat`). New uploads use the `media/v1/{accountId}/{scope}/{kind}/{uuid}.{ext}` layout, generated server-side; `presignUpload` and `confirm` enforce business ownership and the plan media entitlement; `confirm` parses the grammar, validates account/kind/extension and returns the existing row when the same object is confirmed twice. `media.signedUrl` returns a short-lived signed GET for the owner; public listing reads are signed per request inside the directory; ads flyers use the stable `/images/{r2Key}` URL described below. Lifecycle is in place: a daily cron purges businesses past their 90-day retention (objects before rows) and sweeps unreferenced uploads older than 24 hours, while account deletion purges the account prefixes as a fail-safe. `photos` and `flyers` link to `media` through nullable `media_id` columns (legacy `url` values stay readable). Content hardening is in place: `confirm` reads the object, verifies magic bytes, rejects JPEGs that carry GPS EXIF and enforces the 30-second MP3 limit; the R2 CORS rules are versioned in `packages/api/r2-cors.json`. Full EXIF stripping is deferred because it needs an image re-encode; paid pipelines are excluded by the zero-cost rule. The staging round trip is verified end to end (27/27 checks: presign, PUT, confirm, owner and public reads, replace, delete, account deletion), and the retention purge was verified with a synthetic expired business. Missing: the shared upload picker, responsive image variants (WebP/AVIF, `srcset`), and the offline service-worker cache. Native rendering now goes through expo-image with a stable cache key derived from the immutable object path, while the signed URL keeps its 300-second lifetime. Landing flyers also have a stable `GET /images/{r2Key}` public URL with a one-day browser cache; the route only serves flyer media attached to a visible business. Legacy flat keys remain valid for reads and deletes, but `confirm` accepts only v1 keys. The same bucket also holds stamped CFDI documents under the `cfdi/` prefix; those are fiscal archives written by the billing context, not media, and the media key layout never overlaps them. Businesses also have a business-scoped `cover` media kind (JPEG/PNG/WebP up to 2 MiB, available on every plan, business key under `.../cover/{uuid}.{ext}`, moderated and validated like the other image kinds); `photos.setCover` attaches it as the business's single cover photo (`kind: "cover"`), replacing the previous media row and object without cooldown; migration `0028` adds the partial unique index that keeps one cover per business. Account-scoped media (the former `avatar` kind) was removed: every media kind is business-scoped and every upload carries a `businessId`; legacy account keys are rejected by `confirm`, while stored `r2Key` values remain readable and deletable.

## Objective

Centralize all media (product photos, sponsor flyers, spot audio, business covers) on Cloudflare R2 with free-tier limits, and optimize image delivery to the listener and owner apps without interrupting playback. Users: owners upload via owner-portal; listeners read via ads-display and business-directory. Success = fast, cheap, secure media across web and native with no third-party provider dependency.

## Tech Stack

- Storage: Cloudflare R2 (free: 10GB, 1M Class A ops/month, 10M Class B ops/month, egress free)
- Image optimization: client-side compression and free-tier Workers only; no paid image or transform service (hard zero-cost rule)
- Upload pattern: presigned URLs (R2 supports S3-compatible presigned PUT)
- DB: Drizzle + SQLite/D1 (media metadata: key, owner, optional business scope, kind, size, mime, createdAt; one row per object key)
- Language: TypeScript strict
- Lint/format: Biome (replaces ESLint + Prettier)

## Commands

```
Dev web: pnpm --filter web dev
Build: pnpm -r build
Test: pnpm -r test -- --run
Lint: pnpm exec biome check --write .
Typecheck: pnpm -r typecheck
```

## Project Structure

```
packages/api/src/server/routers/media/media.ts → media.presignUpload / media.confirm / media.list / media.signedUrl / media.delete
packages/api/src/domain/media/key.ts → media/v1 key builder and parser (account vs business scope)
packages/api/src/domain/media/content-validation.ts → magic bytes, GPS EXIF and MP3 duration checks
packages/api/src/infrastructure/media/r2-object-storage.ts → R2 S3-compatible client (presigned URLs, head, delete)
packages/db/src/schema/media.ts    → media table (id, ownerId, businessId?, kind, r2Key unique, mime, size, createdAt)
packages/ui/src/optimized-image/optimized-image.tsx → shared image with lazy loading + blur placeholder
packages/ui/src/media-picker.tsx   → shared upload + preview component (Tamagui) — not built yet
apps/web/public/test-streams/      → dev audio fixtures (gitignored .m4a)
```

## Cost constraint (hard)

Image optimization must cost **zero**: no Cloudflare Image Resizing, no
Cloudflare Images, no paid thumbnail/transform API, and no add-on plan. Only the
free-tier R2/Workers allowance, client-side compression, and browser/native
built-ins are allowed. A paid option is out of scope even when it is faster;
speed never justifies a recurring charge.

## Free-Tier Limits (hard)

- R2 storage: 10GB total across all media types.
- Class A ops (PUT/POST/DELETE): 1M/month.
- Class B ops (GET/HEAD): 10M/month.
- Egress: free (R2 has no egress fees).
- Per-file limits (enforced client-side + server-side):
  - Product photos: max 2MB, JPG/PNG/WebP, auto-compressed client-side.
  - Business covers: max 2MB, JPG/PNG/WebP, auto-compressed client-side.
  - Sponsor flyers: max 1MB, JPG/PNG/WebP.
  - Spot audio: max 30s MP3, loudness normalized at upload; the 30s limit is enforced at `confirm` from the stored bytes.

## Upload Flow

1. Client requests a presigned PUT URL from `media.presignUpload` (tRPC, auth required) with `kind`, `contentType`, `sizeBytes` and `businessId`.
2. Server validates the type/size limits and the scope, checks that the business belongs to the authenticated account and that the plan allows the kind (otherwise `NOT_FOUND` or `FORBIDDEN: UPGRADE_REQUIRED`), generates the `media/v1/...` key server-side (UUID and extension included), and returns the presigned URL.
3. Client uploads directly to R2 (no server proxy, saves bandwidth).
4. Client calls `media.confirm` with the key and the declared kind/type/size. The server parses the v1 grammar, requires the account and kind to match the authenticated user, revalidates business ownership and the plan entitlement, requires the key extension to match the declared content type (otherwise `NOT_FOUND`), compares the declared values with the object's real metadata (`BAD_REQUEST` on mismatch), revalidates the real type/size against the kind limits, reads the stored bytes to verify magic bytes, rejects JPEGs carrying GPS EXIF and enforces the 30-second MP3 limit, and stores only the stored metadata. Confirming the same object again returns the existing row instead of creating a duplicate.
5. The response carries the media row and its absolute key. `media.signedUrl` returns a short-lived signed GET URL for the owner of the row; directory public listing reads are signed per request; ads flyers use the stable `/images/{r2Key}` URL described below.

Storage is an explicit dependency, never a silent in-memory fake. `/health`
reports `media: "configured" | "unconfigured"`; when the R2 credentials are
missing or only partially set, any media mutation answers
`503 SERVICE_UNAVAILABLE` with `media storage is not configured`.

### Local development (2026-11-23)

The R2 adapter uses `R2ObjectStorage` when `R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are present, honoring
`R2_BUCKET_NAME` and `R2_ENDPOINT`; `R2_BUCKET_NAME` defaults to
`aqui-suena-r2-staging`. Tests inject `InMemoryObjectStorage` explicitly when
they need media without R2. The staging bucket carries the versioned CORS rules
in `packages/api/r2-cors.json`, which allow browser presigned PUT/GET from
`http://localhost:3000`. The shared adapter covers presigned PUT, signed GET,
HEAD and DELETE.

## Key layout (2026-11-20)

New owner uploads use `media/v1/{accountId}/businesses/{businessId}/{kind}/{uuid}.{ext}`.
The layout is versioned because it changed; `media.r2Key` stays absolute, so old
keys remain valid and a future `v2` can coexist without moving objects. Business
ownership and plan entitlement are enforced at presign and confirm;
`media.signedUrl` signs owner reads, while public listing reads and
deletion/retention remain specified with their slices in
`odd/tasks/feat-owner-media-r2.md`.

The builder and parser live in `packages/api/src/domain/media/key.ts` as pure
functions. A client never chooses a key: it only chooses the kind, content type,
size and the business id. Every kind is business-scoped and requires a
`businessId`; the former account scope was removed with the avatar kind.

### Plan entitlements (T3)

`packages/api/src/domain/media/entitlement.ts` maps the existing plan tiers to
media kinds: every tier includes flyers and business covers; `product-photo`
requires the `full` media tier (paid plans); `spot-audio` is exclusive to
Comercios & Catálogo (the top, most expensive plan) and requires `spotEligible`,
which stays off until it launches. A rejected upload answers `FORBIDDEN` with
`UPGRADE_REQUIRED: billing.upgradeRequired.mediaUpload`.

### Data model landed by T1

Migration `0014_little_shadowcat` adds the storage foundation without touching
existing rows:

- `media.business_id` is nullable and references `businesses(id)` with no
  cascade. Every current media kind is business-scoped and new rows carry the
  owning business; the column stays nullable only for legacy unscoped rows.
  Deleting a business requires deleting its media objects and rows explicitly
  first, so no object is orphaned behind a cascaded row.
- `media.r2_key` has a unique index (`media_r2_key_unique`). It is what makes
  idempotent `confirm` possible: the same object cannot produce two rows.
- Old flat keys such as `product-photo/acc_123/9f2c...` stay valid and are
  stored unscoped (`business_id` NULL) because `r2_key` is absolute.
- The migration is additive (`ALTER TABLE ... ADD COLUMN` plus a unique index),
  so it preserves existing rows and does not rebuild the table.
- Deployment precondition: a database that already ran the flat layout must
  have no two `media` rows with the same `r2_key`, because the old `confirm`
  inserted on every call. Check and deduplicate (keep one row per key) before
  applying; the migration never deletes data on its own.
- Confirming the same object twice returns the existing row: the router looks
  up the key first and re-reads it if a concurrent insert loses the race. Legacy
  flat keys are no longer accepted by `confirm` (reads and deletes still work),
  so only in-flight uploads from before the deploy can surface `NOT_FOUND`.

### Listing links (T6)

`photos.media_id` and `flyers.media_id` are nullable FKs to `media` with
`ON DELETE CASCADE`; `url` is now nullable and a check constraint requires at
least one of the two. Existing rows keep their legacy URL with a null media id.
Writes require a media id: the row is validated against the owner, the business
and the expected kind (`product-photo` for logo/product/work photos, `cover` for
cover photos, `flyer` for flyers), and the old media is deleted after a
replacement. A media row attaches to at most one listing row; attaching it again
answers `CONFLICT`, and unique indexes on `photos.media_id`/`flyers.media_id`
(migration `0016_tense_hellfire_club`) make that rule hold under concurrent
requests. Deleting a photo or flyer deletes its media row and object. Deleting
media cascades the attachment row. A business has at most one cover photo: a
partial unique index on `photos(business_id) WHERE kind = 'cover'` (migration
`0028_open_big_bertha`) enforces it, `photos.setCover` updates the existing
cover row or creates the first one and deletes the replaced media row and
object, re-attaching the current cover media is an idempotent no-op, and covers
do not consume the plan photo quota. Cover uploads follow the same presign,
direct PUT, confirm, validation and moderation path as other images.

Public reads resolve the media link at request time: the directory and ads
endpoints sign the object key when the row has media and the business is
visible, and return the legacy URL otherwise. There is no standalone public
media endpoint; every signed URL is scoped to a listing response.

### Content hardening (T7)

`confirm` reads the stored object once for a new row and validates:

- magic bytes for JPEG, PNG, WebP and MP3 before persisting;
- JPEG EXIF: a GPS IFD in the JPEG APP1 EXIF directory rejects the upload
  (`BAD_REQUEST`) so a listing image never publishes a location from camera
  metadata. XMP metadata and PNG/WebP EXIF chunks are not inspected yet.
- MP3: the frame stream is parsed and a duration over 30 seconds is rejected.
  Spot audio is exclusive to Comercios & Catálogo and still switched off, so
  this is defense in depth until the entitlement opens.

Full EXIF stripping (not just GPS rejection) needs an image re-encode or a paid
image pipeline; it stays deferred, and paid pipelines are excluded by the
zero-cost rule. The R2 bucket CORS rules live in
`packages/api/r2-cors.json` and are applied with
`wrangler r2 bucket cors set <bucket> --file r2-cors.json`.

### AI image insights (support chat, planned)

Public listing media may feed the support assistant's multimodal index: the bytes
stay in R2, OCR text/insight rows go to D1, and `@cf/google/embeddinggemma-2`
vectors (512 dimensions) go to a dedicated Vectorize index. Only public listing
media is indexed; owner-private, hidden, logo, cover and spot audio media never enter
the shared index. The design, free-tier budget and privacy rules live in
`SPEC-support-chatbot.md`; no paid AI Search, Cloudflare Images or paid-billing
model is allowed.

## Lifecycle (T5)

- **Order.** Purges delete the object first and then its row, so a row never
  points at a missing object. A retried delete tolerates `404` when the object
  is already gone.
- **Account deletion.** The paginated row purge runs first, then a fail-safe
  lists and deletes the account prefixes (`media/v1/{accountId}/` plus the four
  legacy `{kind}/{accountId}/` prefixes). A fail-safe error is reported and does
  not abort the rest of the deletion.
- **Retention.** The `*/15` cron keeps its existing jobs, grouped so independent
  domains overlap (invoicing cancellation then archive recovery, payment sweeps
  then renewal reminders, onboarding reminders, media insight retries, support
  cleanup then feedback maintenance) with each job isolated so one failure never
  skips the rest. A separate daily cron (`0 3 * * *`) runs media maintenance: it
  calls `PurgeExpiredBusinesses`, which lists up to `PURGE_BATCH_LIMIT` (50)
  businesses past `retained_until` oldest-first, deletes their media objects and
  rows, and only then deletes the business. The admin endpoint
  `GET /admin/purge-expired-businesses` runs the same service and answers
  `{ businesses, media }`; it answers `503` when media storage is unconfigured.
- **Orphan uploads.** The same daily cron runs `SweepMediaOrphans`: it lists the
  `media/` prefix, keeps every key with a row, and deletes unreferenced objects
  older than 24 hours, capped at `ORPHAN_SWEEP_BATCH_LIMIT` (200) deletions per
  run so a large backlog drains across runs. Legacy presigns stopped with T2, so legacy orphan keys are
  not swept automatically; account deletion still covers them per account.
- **Legacy scope.** Retention purges media rows scoped to the business
  (`business_id`). Legacy rows with `business_id NULL` stay tied only to the
  account and are removed by account deletion; retention does not touch them.

## Image delivery and optimization

The shared `packages/ui/src/optimized-image` component already provides lazy
loading (IntersectionObserver), an optional blur placeholder, `priority` for
above-the-fold media and a stable box with no layout shift. It does **not**
generate `srcset` or thumbnails yet; the owner and listener views currently
receive one signed object per row.

- **Free-tier path (default):** compress/resize on the client before
  `presignUpload` (`browser-image-compression` or Canvas on web,
  `expo-image-manipulator` on native; max edge 1920 px, quality ~0.8, WebP when
  available); enforce the kind's size cap; lazy-load with `OptimizedImage`;
  request the full object only when the item opens. This keeps the 10 GB R2 free
  tier and adds zero recurring cost.
- **Thumbnails/variants:** honest `srcset` (320/640/960) needs a derivative
  pipeline, and both allowed options are free: client-generated thumbnails
  uploaded as a separate derivative, or a free Worker using `@jsquash/webp`/
  `wasm-image-optimization` (CPU-bound; evaluate against Worker limits). Paid
  Cloudflare Image Resizing/Images is **rejected** by the cost constraint. Until
  a free pipeline exists, do not advertise `srcset` or AVIF/WebP negotiation in
  the UI.
- **Format:** the stored object keeps the validated source type (JPEG/PNG/WebP);
  browsers and native views negotiate what they can display. Cloudflare Image
  Resizing would add AVIF/WebP variants automatically if approved.
- **Cache:** object keys are immutable, so the same bytes always live at the
  same path. Signed URLs expire in 300 seconds and are re-requested. Native
  renders through expo-image and keys its memory-disk cache by `origin + pathname`
  (`imageCacheKey`), so rotating `X-Amz-*` query parameters do not defeat the
  cache; the explicit `cacheKey` source property carries that identity. Landing
  flyers use the stable public URL described below, so the browser and desktop
  webview cache them across carousel refetches and visits. Other media still use
  signed URLs and therefore a short-lived per-URL browser cache. Never persist
  signed URLs. On native, CSS `objectFit` and `objectPosition` are translated to
  expo-image `contentFit` and `contentPosition`, including the `"center top"` →
  `"top center"` order.
- **Public landing images:** `ads.carousel` returns
  `${requestOrigin}/images/<r2Key>` for flyer media. `GET /images/<r2Key>`
  rechecks that the object is flyer media attached to a flyer of a visible
  business, answers `404` for anything else and `503` when storage is
  unconfigured, and serves the bytes with `Cache-Control: public,
  max-age=86400`, `ETag` and `X-Content-Type-Options: nosniff`. A matching
  `If-None-Match` answers `304` before reading the object, `HEAD` answers the
  same headers from the object metadata without downloading the body, and the
  route is exempt from the per-IP rate limiter because one page view fetches
  many images. The URL is
  stable because the key is immutable, so the web and desktop caches work
  without a service worker. A business hidden after a client fetched its flyer
  answers `404` on the next uncached request, but that client may keep the
  cached image for up to the one-day TTL. Legacy flyer rows without `mediaId`
  keep their external `url`; owner previews, directory reads and fiscal
  documents keep signed URLs for now.
- **Never block audio:** images load asynchronously; the player and spot preview
  never wait for media.

### Owner previews and documents

- Photos and flyers use the same signed reads as the public views;
  `media.signedUrl` covers the owner's own rows and the directory/ads endpoints
  resolve media attached to visible listings.
- Invoice PDFs use `billing.invoices.downloadUrl` (300 seconds, filename and
  content type signed). The owner viewer should lazy-load `react-pdf`/
  `pdfjs-dist` on web/Tauri and fall back to the signed URL in the system viewer
  on native (`expo-web-browser`); the PDF is ~55 KB and never passes through the
  Worker.
- Spot preview uses the media pipeline with `expo-audio` on native and
  `HTMLAudioElement` on web/Tauri, one shared instance, `preload="metadata"` and
  no transcode. The 30-second limit is enforced at `confirm`; spot audio remains
  exclusive to Comercios & Catálogo and flag-off until launch.

## Code Style

Server-generated key with validation:

```ts
// packages/api/src/domain/media/key.ts
buildMediaKey({
  accountId,
  businessId,
  kind,
  contentType,
});
// media/v1/{accountId}/businesses/{businessId}/{kind}/{uuid}.{ext}
```

The builder validates the kind, its allowed content types and the scope, and generates the UUID. The client never supplies a key.

Conventions: media keys are unique and immutable (UUID), never overwritten; the client never chooses a key; uploads go directly to R2 (no server proxy); client-side compression before upload for images; audio normalized at upload; virus/size guards on server (reject oversized or wrong mime). Content-addressed keys and deduplication are deferred: the direct upload path cannot verify a content hash without downloading the object, and dedup would require reference counting for deletes.

## Testing Strategy

- Framework: Vitest + Testing Library; Playwright headed for upload flows.
- Locations: `packages/api/src/domain/media/key.test.ts`, `packages/api/src/domain/media/entitlement.test.ts`, `packages/api/src/domain/media/content-validation.test.ts`, `packages/api/src/domain/media/sweep-orphans.test.ts`, `packages/api/src/domain/directory/purge-expired-businesses.test.ts`, `packages/api/src/infrastructure/media/r2-object-storage.test.ts`, `packages/api/src/server/routers/media/media.test.ts`, `packages/ui/src/optimized-image/optimized-image.test.tsx`; the media picker test lands with the picker.
- Coverage: 100% on key grammar, presign validation (type/size limits) and the confirm state machine.
- Levels: unit (presign validation, size limits) → integration (presign → upload → confirm → metadata stored) → e2e (owner uploads photo, listener sees it optimized).

## Boundaries

- Always: validate type and size before presigning, verify business ownership and the plan media entitlement on presign and `confirm`, revalidate the real object metadata and the key grammar on `confirm` (never persist client-declared type/size), use unique immutable keys for caching, compress images client-side, normalize audio at upload, run `typecheck + lint + test` before commit, keep audio playing during uploads.
- Ask first: add a new media type, change size limits, add video support.
- Never: proxy uploads through the server (waste bandwidth), store raw uploads without validation, serve objects without an authorization check (the bucket stays private), exceed R2 free tier (10GB), use paid image services (Cloudflare Image Resizing, Cloudflare Images or any transform API), block audio during upload, expose R2 credentials to client.

## Success Criteria

- Owner uploads a product photo → presigned URL → direct R2 upload → metadata stored → listener sees optimized image in <2s on 4G.
- Flyer images in the sponsor carousel load lazily with blur placeholder, no layout shift.
- Spot audio uploads (max 30s MP3) normalize loudness and store metadata.
- R2 free tier is not exceeded (monitoring via Cloudflare dashboard).
- Upload works on web, native (Expo) and desktop (Tauri) from shared `media-picker` component.
- Immutable keys enable infinite cache TTL.
- Image optimization and previews add **zero recurring cost**: no paid transform service or add-on plan.

## Open Questions

- Should we use a free derivative pipeline (client-generated thumbnails or Worker WASM) for `srcset`, or keep the original with lazy loading? Paid Cloudflare Image Resizing/Images is excluded by the zero-cost rule; benchmark CPU and object size before choosing the free option.
- R2 custom domain vs Worker proxy for serving? (Recommendation: Worker proxy for dev/staging, custom domain later — both free.)
- Owner upload lifecycle: quotas and concurrency, bucket CORS, orphan sweeps and variant naming are tracked in `odd/tasks/feat-owner-media-r2.md`.
