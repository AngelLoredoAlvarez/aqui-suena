# Native keyboard handling

Objective: keep native text inputs and the assistant composer visible above the
software keyboard, with the chat log shrinking and Send working while the
keyboard is open.

Design source: `docs/specs/SPEC-native-keyboard-handling.md`.

Branch: `docs/native-keyboard-handling` (planning only).

Delivery: documentation only in this branch. Implementation commits, pushes,
deploys and PRs require explicit authorization.

Test runner: `pnpm --filter mobile test`, `pnpm --filter @aqui-suena/ui test`,
`pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`,
`pnpm test` and `STATIC_EXPORT=1 pnpm --filter web build`.

## Specs

- S1: The native assistant route wraps its full-height content in
  `KeyboardAvoidingView` with `behavior="padding"` and `style={{ flex: 1 }}`.
- S2: Android keeps `softwareKeyboardLayoutMode: "resize"`; `"pan"` is not used,
  so the composer is lifted exactly once.
- S3: The keyboard offset is `0` with the hidden stack header; a future header
  must pass `useHeaderHeight()` as `keyboardVerticalOffset`.
- S4: The chat log stays `flex: 1` / `minH: 0` and uses
  `keyboardShouldPersistTaps="handled"`, so Send works while the keyboard is
  open and the log shrinks before the composer.
- S5: Keyboard handling does not double-apply insets, does not hide the player
  as an overlay and preserves the player frame, position toggle and native
  scrollbar.
- S6: Native Android and iOS manual checks pass; web is unchanged; full checks
  and the static build pass.

## Tasks

- T1 — S1/S3 — inline — add the `KeyboardAvoidingView` wrapper at
  `apps/mobile/app/assistant.tsx`, keep `keyboardVerticalOffset` at 0 for the
  hidden header and document the future header rule.
- T2 — S2 — inline — make
  `android.softwareKeyboardLayoutMode: "resize"` explicit in `app.json` and
  verify it does not conflict with `behavior="padding"`.
- T3 — S4 — inline — add `keyboardShouldPersistTaps="handled"` to the chat
  `ScrollView`, verify the log shrinks and Send works with the keyboard open.
- T4 — S5 — inline — check safe-area padding, player margins/toggle and native
  scrollbar with the keyboard open and closed; adjust only if measurement shows
  a double inset.
- T5 — S6 — inline — run focused and full checks, validate on Pixel_7 and any
  available iOS target, and update this log.

Route notes: keep the work inline; the change touches one route, one shared
chat component and the app config. No parallel writers are needed.

## Verification

- Focus the native composer, type a long message, confirm the caret and
  composer stay above the keyboard.
- Tap Send with the keyboard open.
- Scroll the chat log, check the native scrollbar.
- Toggle the player top/bottom with the keyboard open and closed.
- Check the top search field still behaves.
- Confirm web chat and report layouts are unchanged.
- `pnpm test`, `pnpm -r typecheck`, `pnpm exec biome check .`, `pnpm arch`,
  `STATIC_EXPORT=1 pnpm --filter web build`.

## Log

- L1: Objective — keep native inputs visible above the software keyboard,
  starting with the assistant composer.
- L2: Decision — built-in `KeyboardAvoidingView` with `behavior="padding"` on
  both platforms; keep Android `resize`; no third-party keyboard library in v1.
- L3: Open decisions — player visibility when vertical space is tight, future
  adoption of `react-native-keyboard-controller`, and whether future native
  forms share one wrapper.
- L4 (2026-12-05): Planning created on branch `docs/native-keyboard-handling`.
  No implementation or commits yet.
