# Support conversation context

Objective: persist support conversations server-side so the assistant can answer
follow-up questions from the recent turns of the same conversation, without
client-supplied history, stored listener images or cross-account access.

Design source: `docs/specs/SPEC-support-conversation-context.md`.

Branch: `feature/support-conversation-context` (implementation in the working
tree; no commits, pushes or PRs).

Delivery: implementation merged in PR #213; the `supportConversations` flag is
off by default in code and enabled in staging. Production rollout still waits
for the full staging checklist and privacy-copy approval.

Test runner: `pnpm --filter @aqui-suena/api test`,
`pnpm --filter @aqui-suena/ui test`, `pnpm --filter mobile test`,
`pnpm --filter web test`, `pnpm -r typecheck`, `pnpm exec biome check .`,
`pnpm arch` and `pnpm test`.

## Specs

- S1: Conversations and text turns are persisted in D1, keyed by an opaque
  server-generated id and bound to `account_id` when the request is
  authenticated. No client-supplied history is trusted.
- S2: Anonymous conversations use a 32-byte random token; only its SHA-256 hash
  is stored. Wrong, missing or expired credentials answer `NOT_FOUND` without
  revealing whether the id exists under another owner.
- S3: The model receives at most the last 12 messages (6 turns) and 4,000
  characters of history as role messages, plus the current message and the
  unchanged system prompt.
- S4: The scope gate accepts short follow-ups when the previous on-topic turn
  supplies the subject; retrieval uses a bounded current-plus-previous-user
  query. Moderation still runs on the current message before retrieval or the
  model.
- S5: Blocked, off-topic, rejected and image turns create no rows. Only
  completed, sanitized, on-topic turns are persisted. Listener images are never
  stored in D1, R2, logs, history payloads or the vector index.
- S6: `support.chat` adds optional `conversationId`/`conversationToken` and
  returns conversation credentials; `support.history` restores text history.
  Requests without credentials keep the current stateless behavior. A
  `supportConversations` flag, default off, gates persistence.
- S7: The UI stores the opaque credential with its server-provided `expiresAt`,
  sends it on later turns and restores text history when it is valid. Expired
  credentials are cleared locally without a request, or silently on a 404, and
  start a new conversation. Images are not restored.
- S8: Conversations expire after the configured TTL (proposed 24 hours in v1),
  a scheduled cleanup deletes expired rows with their messages, and account
  deletion removes the account's conversations. The privacy notice states the
  text retention before the flag is enabled.
- S9: Focused tests, the full suite, typecheck, Biome, dependency-cruiser, the
  static web build and a staging validation of two-turn context, history
  restore, expiry and privacy pass.

## Tasks

- [x] T1 — S1/S8 — inline — D1 schema and migration for `support_conversations`
      and `support_messages`, indexes, cascade rules and migration tests. Evidence:
      `packages/db/src/schema/support.ts`, `migrations/0022_yummy_wallop.sql`,
      schema tests green.
- [x] T2 — S1/S2 — inline — domain contracts and D1/in-memory repositories;
      constant-time token hashing and verification; repository tests. Evidence:
      `domain/support/conversation/conversation-token.ts`,
      `support-conversation.ts`, `in-memory-support-conversations.ts`,
      `d1-support-conversations.ts`.
- [x] T3 — S1/S2/S5/S8 — inline — create, load, append and expire use cases;
      ownership checks, message limits, turn persistence after a successful answer,
      no writes for blocked/off-topic turns; focused tests with fakes. Evidence:
      `support-conversation-access.ts`, `support-chat.ts`, `get-support-history.ts`.
- [x] T4 — S3/S4 — inline — context window loader, model `messages` array,
      follow-up scope detector, context-aware retrieval query and prompt tests for
      follow-ups, stale prices/hours and blocked history. Evidence:
      `conversation-context.ts`, `follow-up.ts`, answer use case and Workers AI
      adapter tests.
- [x] T5 — S6 — inline — `support.chat` and `support.history` contracts, router
      wiring, `supportConversations` flag, rate limits, client fetchers and
      backward-compatible stateless tests. Evidence: contract tests, router tests,
      `fetchSupportHistory`, `SUPPORT_CONVERSATIONS_ENABLED` fallback.
- [x] T6 — S7 — inline — UI conversation credential storage on web and native,
      history restore, expired-credential reset, loading/error states and tests;
      no new visible controls. Evidence: `credential-store.ts` stores
      `expiresAt` and drops an expired credential without a request, hook tests,
      web `localStorage` store, native `AsyncStorage` store.
- [x] T7 — S8 — inline — scheduled cleanup for expired conversations, account
      deletion cascade and focused job tests. Evidence:
      `jobs/support-conversation-cleanup.ts`, `DeleteAccount` conversation deletion
      test, worker schedule wiring.
- [x] T8 — S8 — inline — privacy notice copy, README/spec updates and operational
      notes for retention and flag rollout. Evidence: proposed notice text in
      `docs/specs/SPEC-support-conversation-context.md`, README, API README,
      spec status. `docs/designs/` is gitignored, so the untracked design notes
      are not part of the change; legal approval is still pending before
      production.
- [ ] T9 — S9 — inline — full local checks and staging validation: two-turn
      context, history restore, wrong token, expiry, image turn with no stored
      image, account deletion and flag-off fallback. Local checks pass;
      implementation is merged and the staging flag is enabled with the
      conversation endpoints deployed, but the complete staging checklist has
      not been recorded in this task document.

Route notes: keep the implementation inline unless a delegation trigger fires
(parallel units with disjoint edit surfaces or the context backstop). The
schema, domain, router and UI slices touch different files; parallel writers are
allowed only with disjoint surfaces and the parent owning git.

## Verification

- Focused tests for repositories, use cases, context assembly, follow-up scope,
  router contracts, UI credential lifecycle and cleanup.
- `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`, `pnpm test`,
  `STATIC_EXPORT=1 pnpm --filter web build`.
- Staging: `supportConversations` on; two-turn conversation; history restore;
  wrong token; expired conversation; image turn with no image row; account
  deletion; flag off returning the stateless behavior.
- Privacy notice reviewed and published before enabling the flag.

## Log

- L1: Objective — add server-persisted conversation context so follow-up
  questions use recent turns without trusting client history or storing
  listener images.
- L2: Decisions — D1 persistence; opaque id plus hashed 32-byte token;
  account-bound authenticated conversations; 12-message/4,000-character
  context; bounded follow-up scope and retrieval; only successful sanitized
  turns persisted; 24-hour TTL proposed; `supportConversations` flag default
  off; history restore included.
- L3: Open decisions — exact TTL, whether anonymous and authenticated retention
  differ, credential storage on the client, conversation/message limits and
  privacy copy approval.
- L4 (2026-12-05): Planning created on branch
  `feature/support-conversation-context`. No implementation or commits yet.
- L5 (2026-12-06): Adopted the v1 defaults: 24-hour retention for anonymous and
  authenticated conversations, history restore in v1, web `localStorage` and
  native `AsyncStorage` credential storage, 100 messages per conversation and
  the existing request rate limiter for new-conversation abuse. Legal approval
  remains required before enabling the flag in production.
- L6 (2026-12-06): Implemented T1–T8 in the working tree with strict TDD:
  schema and migration, token hashing, repositories, access, bounded context,
  follow-up detection, chat and history use cases, contracts, router, client,
  UI restore, cleanup job and account deletion. No commits.
- L7 (2026-12-06): Verification — focused suites passed; `pnpm -r typecheck`,
  `pnpm exec biome check .`, `pnpm arch`, `pnpm test`,
  `STATIC_EXPORT=1 pnpm --filter web build` and `pnpm check:singletons` pass.
  T9 staging validation remains pending deploy authorization.
- L8 (2026-12-06): Independent verification found no blockers; S1-S8 pass and S9
  is partial only because staging is pending. Corrected its advisories:
  `support.history` is gated by the conversation flag, history is a POST so the
  token stays out of URLs, the local Node D1 adapter implements `batch`, the UI
  waits for restore before sending, a conversation-limit response clears and
  retries once, and a failed first-turn write returns no credential. Added a
- L9 (2026-12-06): Added the local credential cleanup: `support.chat` returns
  `expiresAt`, the credential store persists it and drops the entry when it has
  passed, and credentials without a valid expiry keep working until the server
  answers 404. Verified with focused tests; no commits.
- L10 (2026-12-06): Delivered in commits `a186204` (DB), `624649b` (API),
  `9f9b37c` (UI) and `c58c61a` (docs); PR #213. Staging validation and privacy
  approval remain pending.
- L11 (2026-12-15): Documentation sync — the implementation is merged on `main`
  (PR #213) and staging has `SUPPORT_CONVERSATIONS_ENABLED = "true"`; the
  conversation endpoints are live there. Updated the spec and README to remove
  the stale working-tree/branch status; the remaining open item is the complete
  staging validation checklist plus production privacy-copy approval.
