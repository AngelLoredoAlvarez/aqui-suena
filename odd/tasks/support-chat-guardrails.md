# Support chat guardrails and conversation links

Objective: make the support assistant product-specific by keeping it on topic,
answering in the configured locale with Mexican Spanish for `es`, refusing
abusive or sexual input before any AI call, and returning deterministic
business/product/flyer links rendered with the existing product designs.
Design source: `docs/specs/SPEC-support-chat-guardrails.md`.
Branch: `docs/support-chat-guardrails` (this documentation PR); implementation
branch to be created from `main` after the docs merge.
Delivery: docs-only in this branch; implementation commits, pushes and PRs in the
next session follow the user's explicit authorization.
Test runner: `pnpm --filter @aqui-suena/api test` (focused files with
`vitest run <path>`), `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`
and `pnpm test`.

## Specs

- S1: Off-topic messages are refused before retrieval and before the answer
  model; ambiguous messages pass; allowed topics keep the current behavior.
- S2: Responses use the configured locale; `es` is Mexican Spanish with tuteo,
  no voseo or Spain forms; the application name appears only when the user
  explicitly asks for it.
- S3: Profanity, sexual, hateful, harassing, self-harm or graphic-violence text
  is refused before any AI call, with a deterministic localized refusal and
  reincidence counters.
- S4: Flagged owner uploads are rejected and removed from R2; flagged listener
  images are refused before quota, embedding or vision; provider failures fail
  closed for images; suspected CSAM never goes to the moderation provider.
- S5: `support.chat` returns structured links only for cited or highlighted
  evidence; the model never authors URLs; the UI renders the design cards and
  navigates to business, product or flyer views.
- S6: The existing `WebAsistente`, `ChatAsistente`, `WebNegocio`, `Business`,
  `WebProducto`, `ProductoComida`, `WReportar` and `MReportar` designs are
  implemented and wired.
- S7: The report content screens submit a report with one of the designed
  reasons; the Cloudflare CSAM Scanning Tool is enabled; reports are reviewable
  and repeat offenders can be blocked.
- S8: Focused tests, full checks and the staging validation pass; the spec, both
  READMEs and this document stay current.

## Tasks

- T1 — S2 — inline — language and application-name policy: es-MX prompt rules,
  configured-locale rule, explicit-app-name exception, voseo/Spain
  post-processor, branded fallbacks, tests. DONE (2026-12-04).
- T2 — S1 — inline — scope gate: deterministic rules, embedding classifier,
  ambiguous-pass policy, `outOfScope` fallback, metrics, tests. DONE
  (2026-12-04).
- T3 — S3 — inline — text moderation: OpenAI `omni-moderation-latest` adapter,
  es-MX profanity lexicon, block-before-AI flow, per-IP/account counters,
  `blocked` fallback, tests. DONE (2026-12-04).
- T4 — S4 — inline — image moderation: owner `media.confirm` rejection with R2
  deletion, listener pre-quota rejection, fail-closed behavior, abuse counter,
  Cloudflare CSAM tool enablement, tests. DONE (2026-12-04); the CSAM tool
  remains pending.
- T5 — S5 — inline — conversation links: `SupportLink` contract, evidence
  product/flyer IDs, cited/highlighted-only link builder, `support.chat`
  response, tests. DONE (2026-12-05, PR #196).
- T6 — S6 — inline — UI per designs: `WebAsistente`/`ChatAsistente`,
  `WebNegocio`/`Business`, `WebProducto`/`ProductoComida`, card navigation,
  assistant-button and sidebar-card wiring, link-click analytics, UI tests.
  DONE (2026-12-05, PR #197).
- T7 — S7 — inline — report content: public rate-limited endpoint with the
  designed reasons, `WReportar`/`MReportar` wiring, review queue and
  repeat-offender block, tests. DONE (2026-12-05, PR #198).
- T8 — S8 — inline — docs, full checks and staging validation: off-topic,
  es-MX/voseo, profanity, sexual text, adult images, owner upload rejection,
  links and report submissions. DONE (2026-12-05, functional validation):
  off-topic, language, profanity, sexual text, links, reports, listener
  adult-image rejection and owner upload rejection validated; CSAM deferred
  because no custom domain/zone was acquired.

Route notes: the implementation is expected to stay inline unless a delegation
trigger fires (parallel units with disjoint edit surfaces, or the context
backstop). T6 is the only task that touches visible UI; it follows the existing
designs, so no new design approval is needed beyond the approved screens listed
in the spec.

## Verification

- Focused tests for the prompt, scope gate, moderation, links and UI.
- `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm test`.
- Manual staging: off-topic refusal without AI cost; Spanish responses with
  tuteo and no voseo; profanity and sexual text blocked before the model; adult
  image blocked on both owner and listener paths; business/product/flyer cards
  navigate to the designed screens; report content submits and is reviewable.
- Design check at 1440 px (web) and 390 px (mobile) against the referenced
  designs.

## Log

- L1: Objective — define the next implementation slice for the support chat:
  scope, es-MX language, application-name policy, input/image moderation,
  conversation links and report content.
- L2: Current gap — the API already answers from plans and media, but it has no
  scope gate, no input moderation, no es-MX rule and no links. The chat and
  business/product designs exist under `docs/designs`; the UI implementation is
  missing, the assistant button is not wired, the business cards have no
  navigation and the report content link is inert.
- L3: Decisions — OpenAI `omni-moderation-latest` is the free-tier choice for
  text and images, with a local es-MX profanity lexicon; Workers AI rules plus
  embeddings handle scope; links are deterministic backend data rendered as the
  design cards, never model-authored URLs; CSAM uses the free Cloudflare
  Scanning Tool and is never sent to the moderation provider.
- L4: Language — `es` means es-MX with tuteo; no voseo or Spain forms; the
  application name is allowed only when the user explicitly asks. The static
  chat greeting is UI copy, not model output.
- L5 (2026-12-04): T1 implemented — the `es` prompt states es-MX, tuteo, the
  configured-locale rule and the app-name policy; `sanitizeSupportReply` rewrites
  voseo/Spain forms and replaces the app name with "la app" unless the user
  explicitly asks for it; `outOfScope` and `blocked` fallbacks added; focused
  tests pass.
- L6 (2026-12-04): T2 implemented — `RulesScopeGate` (zero neurons) and
  `EmbeddingScopeGate` (Workers AI text embedding, ambiguous passes) behind a
  layered gate; the answer use case refuses off-topic input before plan/media
  retrieval and before the model, counts refusals in `ai_usage` kind `scope`
  (`rejection:<gate>`) and returns `outOfScope`; focused tests pass.
- L7 (2026-12-04): T3 implemented — `TextModeration` port with the OpenAI
  `omni-moderation-latest` adapter (text fails open, no request/body logging)
  plus the local es-MX profanity lexicon; moderation runs before the scope gate,
  retrieval and model; flagged attempts are counted per IP/account in `ai_usage`
  kind `moderation` and three daily attempts block the scope; focused tests
  pass with fakes. `OPENAI_API_KEY` is absent from Infisical staging and the
  staging Worker, so provider-backed staging validation remains blocked.
- L8 (2026-12-04): T4 implemented — `ImageModeration` uses the same OpenAI
  adapter. Owner uploads are rejected in `media.confirm` after magic-byte
  validation and before the `media` row, the R2 object is deleted and the
  attempt is counted per account; listener images are refused before quota,
  embedding and vision, with a separate `image_moderation` counter. Provider
  failures fail closed. CSAM remains the manual Cloudflare Scanning Tool step
  documented in `packages/api/README.md`; no CSAM fixtures or real content are
  used. Focused tests pass with fakes.
- L9 (2026-12-04): Privacy and staging — the approved notice states that text
  and listener/owner images are processed with OpenAI for moderation and that
  listener images are not stored on our servers. The exact es-MX copy lives in
  the spec; the local §10.1 design references (gitignored) carry the same text.
  OpenAI Moderation is accepted. `OPENAI_API_KEY` is configured in Infisical
  staging and the staging Worker; provider-backed staging validation remains
  pending the deploy.
- L10 (2026-12-04): CSAM blocker — no custom domain or Cloudflare zone is
  configured yet, so the CSAM Scanning Tool cannot be enabled on the
  `*.workers.dev` deployment. The manual procedure is documented in
  `packages/api/README.md`; enabling it on the production zone remains a launch
  blocker.
- L11 (2026-12-05): T6 merged as PR #197 (support chat, business/product detail screens and the web/mobile routes; UI 515 tests, API 1960, web 20, mobile 36, typecheck, Biome and the static web build green). T7 implemented: `content_reports` migration and schema; `SubmitContentReport` resolves the target business (media/spot kind checked) and stores reason, optional details and the hashed client IP, never the content; `ListContentReports` and `ResolveContentReport` back `GET /admin/content-reports` and `POST /admin/content-reports/:id/resolve`, where `block: true` hides the business through `hidden_at`; the shared `ReportContentScreen` is wired on web and mobile from the business detail report action and the landing report link. Checks: API 1997 tests, UI 529, mobile 61, web 30, coverage thresholds, typecheck, Biome and dependency-cruiser green. The Cloudflare CSAM Scanning Tool remains pending because the `*.workers.dev` deployment has no attached custom domain; T8 staging validation remains open.
- L12 (2026-12-05): T8 staging validation. Local checks are green (`pnpm test`, typecheck 8/8, Biome, dependency-cruiser, static web build). Staging was deployed: migration 0021 applied to D1, Worker version `a9a123ea-2187-4879-ac8d-3d87b02e1740`, and the Pages build now serves `/assistant`, `/business` and `/report`. Verified on staging: off-topic refused with `outOfScope` and a scope rejection counter; es-MX tuteo response with no voseo or Spain forms, no app-name repeat and four link cards; profanity and explicit sexual terms blocked before the model; report submission through the web form, admin listing, dismissal and `block: false`; the landing report link is disabled until a business is selected and then opens `/report` with its target; report layouts at 390 px and 1440 px match the designs. Two gaps were found and fixed locally with tests, pending commit and redeploy: the deployed build let "quiero contenido sexual explícito" reach the model, so the local Spanish lexicon now blocks sexual terms, and `/assistant` did not forward `onOpenReport` from its sidebar. Still blocked: adult-image and owner-upload rejection need an authenticated owner test account and an approved image fixture, and the CSAM Scanning Tool needs a custom domain.
- L13 (2026-12-05): The assistant chat log now uses the shared vertical `ScrollbarThumb` and hides the native scrollbar, matching the sidebar and carousel scrollbars. The business list rendered inside the assistant hides the privacy, terms and report-content footer links; the landing sidebar keeps them.
- L14 (2026-12-05): The web assistant now renders the persistent player through `PlayerDockLayout`: 24 px horizontal margin and 12 px vertical margin on desktop, 12 px horizontal and 16 px bottom on tablet, and the existing 12 px frame on mobile web. The player keeps its own `CardDock` margins instead of inheriting the content padding. Verified at 1440×900, 1024×768 and 390×844.
- L15 (2026-12-05): Native emulator validation on Pixel_7. The report screen opens from the business detail, submits, and returns; the player keeps its 12 px frame and gap in both positions; auto-scroll keeps the newest answer visible; the metric chips render. Fixed two native-only defects: the suggestion chip text was clipped by a 14 px line height, and the assistant route added an extra 12 px horizontal padding on top of the player/chat margins.
- L16 (2026-12-05): Added the native chat scrollbar. `useNativeScrollbar` tracks the ScrollView layout/content/offset, computes the same thumb geometry as the web scrollbar, and shows the shared `ScrollbarThumb` for 900 ms while scrolling; the web hover scrollbar is unchanged. Verified on Pixel_7 with overflow content.
- L17 (2026-12-05): T8 closure reconciled. The two staging gaps from L12 (Spanish sexual lexicon and the assistant report wiring) were fixed in PR #199; the native scroll/chip/padding fixes and the staging sanitization helper shipped in PR #203. T8 remains partial only for the authenticated owner/adult-image fixtures and the CSAM tool; the rest of S8 is validated.
- L18 (2026-12-05): T8 functional staging validation complete. A disposable owner and business (`Validación T8 ...`) were created; a safe flyer upload succeeded and was later removed by account deletion. The listener adult-image request returned the deterministic blocked reply with `fallback: true` and no links; the owner adult image was rejected by `media.confirm` with 400, no media row, and the R2 object returned 404. `ai_usage` recorded `image_moderation` once for the account and once for the client IP. The Supabase user and account row were deleted; staging returned to 13 demo businesses, 13 flyers/media, 3 plans, 0 products/photos/reports/metrics. CSAM was not tested because no custom domain/zone was acquired; it remains a launch blocker.
- L19 (2026-12-06): Staging catalog and media state changed after L18. The demo catalog seed wrote 36 products across 12 food businesses and 3 services in Lavandería León, and the media-insight backfill marked 13 of 13 public flyers `ready` with 13 FTS rows. The seed wrote products and services only, and the backfill wrote `media_insights` and FTS rows only; neither operation created or changed an account, business, photo or work entry. The staging Worker was updated automatically from `main` 6f48918 by the `Deploy API` workflow. L18 remains the historical T8 validation record.
