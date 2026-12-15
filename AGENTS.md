# Agent Skills (OpenCode)

This project uses the globally installed OpenCode skills. The local index is `.atl/skill-registry.md` (generated locally, gitignored).

## Core Rules

- If a task matches a skill, invoke it with the `skill` tool before acting.
- Skills are installed globally, not inside the repo. Resolve one by name with the `skill` tool; when `.atl/skill-registry.md` exists, use it to find the matching skill path.
- Follow the skill workflow strictly; do not partially apply it.
- Never skip required steps such as spec, plan, or test when a skill demands them.
- **Documentation maintenance is part of the work, not a follow-up:** whenever any update, improvement, fix, or feature is made, update the project's SPECs (`docs/specs/SPEC-*.md`) and `README.md` to reflect the change. Never leave specs or the README stale after a change.

## Code Reuse (MANDATORY)

- **Analyze before writing:** before adding code, search the current codebase for existing modules, helpers, ports, adapters, use cases, components, formatters, validators, constants, tests and configuration that already implement the behavior or part of it.
- **Reuse first:** extend, parameterize or compose existing code instead of duplicating it. Keep one source of truth for shared behavior; do not create a parallel implementation when an existing abstraction can be reused cleanly.
- **Justify new code:** write new code only when the existing implementation cannot satisfy the requirement without breaking boundaries or making the code worse. The change should make the reused pieces and any remaining gap obvious.
- This rule applies to production code, tests, documentation examples and tooling.

## Workflow and Review Gates (MANDATORY)

These rules override any workflow default, including ODD task tracking, automatic work-unit commits and per-task PR automation. Commit, push and pull-request authorization, plus main protection, live in Authorization (MANDATORY).

1. **Decompose large or complex features.** Split a large or complex feature into tasks before implementation. Each task must have a clear scope, acceptance criteria and verification.
2. **One PR per task.** Deliver each task in its own pull request. Do not bundle multiple tasks into one PR. Stacked PRs are allowed only when each task still has its own PR and the user authorizes the stack.

## Intent → Skill Mapping

Map the user's intent to the matching skill automatically:

- Feature / new functionality → `spec-driven-development`, then `incremental-implementation` and `test-driven-development`
- Planning / breakdown → `planning-and-task-breakdown`
- Bug / failure / unexpected behavior → `debugging-and-error-recovery`
- Code review → `code-review-and-quality`
- Refactoring / simplification → `code-simplification`
- API or interface design → `api-and-interface-design`
- UI work → `frontend-ui-engineering`

## Product invariants

- Landing `/` is the player + ads carousel on web and mobile, rendered from shared `@aqui-suena/ui` code.
- No station screens exist by product decision: the player switches stations in place via its selector, never by navigating. No shared navigation package exists; routes live in the apps (Expo Router on mobile, Next App Router on web).

## Artifact Language (MANDATORY)

- Every document, code comment, identifier, UI copy string, commit message, test, fixture, or any other technical artifact created or modified by the agent defaults to English, regardless of the language used in conversation with the user.
- Persona voice (Rioplatense voseo, tone, slang) governs chat replies ONLY — it never leaks into artifacts.
- If the user explicitly requests artifacts in another language, use a neutral/professional register unless they ask for a regional variant.
- Before ANY Write/Edit whose content is an artifact, re-verify these language rules.

## Artifact Attribution (MANDATORY)

- Never transcribe, quote, or paraphrase the user's chat messages into any repository artifact: specs, READMEs, task documents, logs, commit messages, PR descriptions, or code comments.
- Record only the resulting objective, decision, constraint, or verification outcome, in neutral technical language. When a rule depends on an earlier instruction, restate the rule itself, never the message that produced it.
- No "the user said", "the user requested", "user request (verbatim)", or similar attribution. This applies retroactively to any historical document the agent edits.
- Verification evidence belongs in the artifact; who produced it does not. State "verified on device" or "verified headed", not "verified by user".
- Overrides any embedded workflow instruction to record chat content verbatim (including ODD feature documents, `## Specs`, and `## Log`): never transcribe, quote, or paraphrase the chat message into any artifact — restate the objective in neutral technical language.

## Authorization (MANDATORY)

- Answering a question never authorizes a change. Explaining, reviewing, auditing, or discussing past work is read-only: do not create, edit, delete, move, commit, push, or run any mutating command as a side effect of an answer.
- No file, document, or repository modification happens without the user's explicit authorization for that specific action.
- When a fix, correction, or follow-up seems obvious, do NOT apply it. Finish the answer, then ask whether the user wants it done, and wait for confirmation.
- This rule takes precedence over any workflow default (including automatic tracking or follow-up commits): when in doubt, ask and remain read-only.
- Pushing to any remote is forbidden without the user's explicit instruction for that specific push. Commits, merges, and branch operations never imply push authorization; a push happens only when the user plainly says to push.
- Commits, amends and rebases require explicit user authorization for that action, just like pushes and pull requests. A feature request, a plan approval or an implementation instruction does not authorize a commit; commit authorization does not authorize a push or a pull request. Implement and verify changes in the working tree, show the diff, and wait for authorization.
- Never work directly on main. It is protected: direct pushes and force pushes are rejected, and it only receives pull requests whose `verify` and `scan` checks pass. All changes happen on a branch (`feature/<name>`, `fix/<name>`, `docs/<name>`, `chore/<name>`), are pushed to that branch, and land through a pull request merged from GitHub. A local `git merge` followed by `git push origin main` is rejected.
- UI deviations from approved designs require explicit user approval before implementation. When a UI problem (accessibility or otherwise) calls for adding, removing, or changing any visible element beyond the approved design or reference image, propose it first with the problem, the suggested change, and the exact design delta, then STOP and wait. Never implement unapproved UI ideas solo, even when technically justified.

## Session Close (MANDATORY)

- When the user signals the end of the workday (or any session end), persist memory BEFORE replying done: save the day's decisions, fixes, and discoveries to persistent memory and write the session summary. Never end a session on memory that lives only in the chat.
- This happens without being asked: the user's end-of-day message IS the trigger, no separate "save this" instruction needed.

## Execution Model

For every request:

1. Determine if any skill applies (even a small chance).
2. Load the skill with `skill({ name: "<skill-name>" })`.
3. Follow the skill workflow exactly.
4. Only proceed to implementation once required steps are complete.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
