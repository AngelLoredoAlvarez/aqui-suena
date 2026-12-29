# Feature: business cover image

Objective: let a business own one replaceable cover image alongside its logo, expose the cover through the media pipeline and public photo reads, and render logo and cover on the business detail screen. Branch `feature/business-cover-image`; commits only on explicit instruction. Specs: `docs/specs/SPEC-business-directory.md`, `docs/specs/SPEC-media-storage.md`, `docs/specs/SPEC-owner-portal.md`.

## Specs

- S1 — Media: new business-scoped `cover` media kind (JPEG/PNG/WebP, max 2 MiB, available on every plan) with keys under `media/v1/{accountId}/businesses/{businessId}/cover/{uuid}.{ext}`, image validation and moderation like the existing image kinds.
- S2 — Photo model: `kind: "cover"` photo rows linked to a `cover` media row; a D1 partial unique index enforces at most one cover per business, the repositories mirror that invariant, and generic photo create/update cannot create or convert covers.
- S3 — API: protected owner-only `photos.setCover({ businessId, mediaId })` creates or replaces the business cover at any time without cooldown, removes the replaced media object and row, is idempotent for the current media, rejects missing/foreign/wrong-kind media and media attached elsewhere, does not consume the plan photo quota, and returns the cover photo view with a resolved signed URL.
- S4 — Display: `photos.listByBusiness` exposes the cover with its resolved URL; the business detail screen renders a cover banner (100 px mobile, 220 px tall wide, 140 px compact wide) above the existing logo header using `businessCover(photos)`, with no placeholder when absent and matching skeleton blocks; product thumbnails never fall back to the cover.
- S5 — Registration screen: `BusinessDetailsScreen` exposes a cover picker placeholder (`business-cover-upload`, `onPickCover`) with es/en copy beside the logo picker; draft persistence stays unchanged (media upload wiring remains pending alongside the logo picker).
- S6 — Docs and verification: specs, README and migration test updated; focused and full test suites, typecheck, Biome, architecture, singleton and web build measurements green.

## Tasks

- T1 — Media kind `cover`, limits, business scope, entitlement and media router picklist/moderation; API tests. Route: inline. Status: done. Covers S1.
- T2 — Photo kind `cover`, Drizzle partial unique index + generated migration (`0028_open_big_bertha.sql`), D1/in-memory repository support and conflict mapping, `setBusinessCover` use case and `photos.setCover` router; API/DB tests. Route: inline. Status: done. Covers S2, S3.
- T3 — Shared UI cover selector, banner component, detail rendering (mobile/wide) and shared/web skeleton cover blocks; UI tests. Route: inline. Status: done. Covers S4.
- T4 — Registration cover picker placeholder and es/en dictionary; UI tests. Route: inline. Status: done. Covers S5.
- T5 — Specs, README and feature documentation updates. Route: inline. Status: done. Covers S6.
- T6 — Full verification and performance measurements. Route: inline. Status: done. Covers S6.

## Log

- L1 — Add one cover image per business, replaceable on demand, reusing the existing R2 media pipeline and photo attachments; display logo and cover together on the business detail screen.
- L2 — RED/GREEN T1: media kind, key grammar, entitlement and media router tests failed before `cover` was added (`MediaValidationError`, picklist schema error) and passed after `MEDIA_LIMITS.cover` (2 MiB, JPEG/PNG/WebP), business scope, all-plan entitlement, router picklist and moderation set updated.
- L3 — RED/GREEN T2: `photos.setCover` use case/router, D1 repository and migration tests failed before implementation; added `PhotoKind` `cover`, `findByBusinessAndKind` on both repositories, partial unique index `photos_business_cover_unique` with migration `0028_open_big_bertha.sql`, in-memory/D1 single-cover conflict mapping, replace/delete lifecycle, idempotent same-media handling, no photo-quota consumption and generic create/update guards; cover media is skipped by AI insight ingestion through the existing non-product-photo branch.
- L4 — RED/GREEN T3–T4: UI selector, banner, skeletons, registration picker and dictionary tests failed before implementation; added `businessCover`, `BusinessCover`/`businessCoverHeight` (100/140/220 px), cover banner above the header on mobile and wide views, cover skeleton blocks in shared and web route skeletons with matching CSS heights, product-thumbnail fallback exclusion, and the `business-cover-upload` placeholder with `businessCoverUpload` es/en copy.
- L5 — Scope note: the owner portal has no media upload wiring for logo or cover yet (registration submission/publish is pending), so the cover matches the existing logo level: media upload API, single replaceable `photos.setCover`, display on the business detail and a picker placeholder in the registration details screen.
- L6 — Verification: API 307 files / 3142 tests, DB 13 files / 95 tests, UI 100 files / 1018 tests, root `pnpm test` 7 tasks green; `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm check:singletons` and the `db:generate` drift check green. Web e2e: 181/182 on the full 3-worker run with the wide-search navigation test passing when re-run in isolation (chromium-es and chromium-en); the earlier run also had an auth-layout viewport flake that passed in isolation. Static export measurement against the current main build: export 4,825,420 → 4,827,768 bytes (+0.049%), index.html unchanged (53,438 bytes), landing initial JS 1,046,410 → 1,046,601 raw (+0.018%) / 339,225 → 339,257 gzip (+0.009%), landing CSS 47,431 → 47,622 raw (+0.40%) / 8,440 → 8,467 gzip (+0.32%); all under the 0.5% guardrail, so CONSTRAINTS baselines are unchanged.
