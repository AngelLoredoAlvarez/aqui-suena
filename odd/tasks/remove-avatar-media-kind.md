# Feature: remove account avatar media kind

Objective: remove the unused account-level avatar concept from the app: media kind, account-scoped key handling, entitlement, upload moderation/legacy cleanup and avatar wording on the business logo presentation. Branch `feature/business-cover-image` (same uncommitted workspace); commits only on explicit instruction. Specs: `docs/specs/SPEC-media-storage.md`, `docs/specs/SPEC-business-directory.md`, `docs/specs/SPEC-memberships.md`, `docs/specs/SPEC-landing.md`, the support specs and `README.md`.

## Specs

- S1 — Media kinds: `avatar` removed from `MediaKind`, `MEDIA_LIMITS`, the media router picklist and image-moderation set; `presignUpload` requires `businessId` for every kind and plan entitlement has no avatar special case.
- S2 — Key layout: only `media/v1/{accountId}/businesses/{businessId}/{kind}/{uuid}.{ext}` is built and parsed; account-scoped keys are rejected; stored `r2Key` values remain absolute for reads and deletes.
- S3 — Cleanup and fixtures: account-deletion legacy prefixes drop `avatar`; tests, repository fixtures, staging insight fixtures and the 0014 migration fixture use business-scoped kinds; account-scoped media tests assert the removed kind and account keys are rejected.
- S4 — Vocabulary and verification: business-detail skeleton selector/text uses `logo` instead of `avatar`; active specs, README and task history updated; full checks and performance measurements recorded.

## Tasks

- T1 — Media kind, key builder/parser, storage input, entitlement and media router cleanup with API/DB tests. Route: inline. Status: done. Covers S1, S2.
- T2 — Account deletion, fixtures, migration test, UI skeleton selector and test wording cleanup. Route: inline. Status: done. Covers S3, S4.
- T3 — Docs, README, full verification and performance measurements. Route: inline. Status: done. Covers S4.

## Log

- L1 — Removed the account avatar media kind because the app has no user-profile avatar; all media kinds are now business-scoped.
- L2 — API media router tests use business-scoped flyer/cover fixtures; explicit negative tests pin that `avatar` is rejected by validation, key building, scope resolution and `presignUpload`, and that account-scoped keys fail `parseMediaKey`/`confirm`.
- L3 — Legacy stored avatar media rows/objects remain readable/deletable through their absolute `r2Key`; the flat `avatar/` prefix is no longer part of the account-deletion fail-safe list (new rows never use it, and the account prefix purge still removes `media/v1/{accountId}/...` objects).
- L4 — Verification: API 307 files / 3139 tests, DB 13 files / 95 tests, UI 100 files / 1018 tests, root `pnpm test` 7/7 tasks; `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm check:singletons` and `db:generate` drift check green; `e2e/skeleton-layout.spec.ts` 22/22 after the selector rename.
- L5 — Clean static export measurement vs clean main build: export 4,825,420 → 4,810,767 bytes (-0.30%), index.html 53,438 → 52,753 raw (-1.28%) / 10,192 → 10,086 gzip (-1.04%), landing initial JS 1,046,410 → 1,046,601 raw (+0.018%) / 339,225 → 339,257 gzip (+0.009%), landing CSS 47,431 → 46,931 raw (-1.05%) / 8,440 → 8,370 gzip (-0.83%); all within the 0.5% guardrail.
