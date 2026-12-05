# Support conversation context

Objective: persist support conversations server-side so the assistant can answer
follow-up questions from the recent turns of the same conversation, without
client-supplied history, stored listener images or cross-account access.

Design source: `docs/specs/SPEC-support-conversation-context.md`.

Branch: `feature/support-conversation-context` (planning only).

Delivery: documentation only in this branch. Implementation commits, pushes,
deploys and PRs require explicit authorization.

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
- S7: The UI stores the opaque credential, sends it on later turns and restores
  text history when it is valid. Expired credentials are cleared silently and
  start a new conversation. Images are not restored.
- S8: Conversations expire after the configured TTL (proposed 24 hours in v1),
  a scheduled cleanup deletes expired rows with their messages, and account
  deletion removes the account's conversations. The privacy notice states the
  text retention before the flag is enabled.
- S9: Focused tests, the full suite, typecheck, Biome, dependency-cruiser, the
  static web build and a staging validation of two-turn context, history
  restore, expiry and privacy pass.

## Tasks

- T1 — S1/S8 — inline — D1 schema and migration for `support_conversations`
  and `support_messages`, indexes, cascade rules and migration tests.
- T2 — S1/S2 — inline — domain contracts and D1/in-memory repositories;
  constant-time token hashing and verification; repository tests.
- T3 — S1/S2/S5/S8 — inline — create, load, append and expire use cases;
  ownership checks, message limits, turn persistence after a successful answer,
  no writes for blocked/off-topic turns; focused tests with fakes.
- T4 — S3/S4 — inline — context window loader, model `messages` array,
  follow-up scope detector, context-aware retrieval query and prompt tests for
  follow-ups, stale prices/hours and blocked history.
- T5 — S6 — inline — `support.chat` and `support.history` contracts, router
  wiring, `supportConversations` flag, rate limits, client fetchers and
  backward-compatible stateless tests.
- T6 — S7 — inline — UI conversation credential storage on web and native,
  history restore, expired-credential reset, loading/error states and tests;
  no new visible controls without design approval.
- T7 — S8 — inline — scheduled cleanup for expired conversations, account
  deletion cascade and focused job tests.
- T8 — S8 — inline — privacy notice copy, README/spec updates and operational
  notes for retention and flag rollout.
- T9 — S9 — inline — full local checks and staging validation: two-turn
  context, history restore, wrong token, expiry, image turn with no stored
  image, account deletion and flag-off fallback.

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
