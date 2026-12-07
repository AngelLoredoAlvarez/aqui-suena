# Native keyboard handling

Objective: keep native text inputs and the assistant composer visible above the
software keyboard, with the chat log shrinking and Send working while the
keyboard is open.

Design source: `docs/specs/SPEC-native-keyboard-handling.md`.

Branch: `fix/native-keyboard-handling` (implementation).

Delivery: implementation in the working tree; commits, pushes, deploys and PRs
require explicit authorization.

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

- T1 — S1/S3 — inline — DONE: `KeyboardAvoidingView` added at
  `apps/mobile/app/assistant.tsx` with `behavior="padding"`, offset 0 and
  `enabled` off on web; the future-header rule stays documented.
- T2 — S2 — inline — DONE: `android.softwareKeyboardLayoutMode: "resize"` is
  explicit in `app.json`; the manifest keeps `adjustResize` and `"pan"` is not
  used.
- T3 — S4 — inline — DONE: `keyboardShouldPersistTaps="handled"` on the chat
  `ScrollView`; the log keeps `flex: 1` / `minH: 0`.
- T4 — S5 — inline — DONE: `useKeyboardVisible` collapses the bottom safe-area
  padding while the keyboard is visible and restores it on hide; the route
  `YStack` sets `minH={0}` so the column can shrink. The player stays in flow
  and the log shrinks first on the phone; on the tablet Gboard's toolbar strip
  still covers the bottom player (IME inset excludes that strip).
- T5 — S6 — inline — automated checks pass (focused mobile and UI tests,
  typecheck, Biome, dependency-cruiser, static web build). Pixel_7 device
  verification passed; Pixel_Tablet composer passed with the Gboard toolbar
  follow-up; iOS remains pending.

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
- L5 (2026-12-07): Implemented on branch `fix/native-keyboard-handling` with
  strict TDD: the route KAV wrapper and the keyboard-visibility hook were
  covered by mobile tests (including listener cleanup), and the chat scroll
  prop by a focused UI test. `useKeyboardVisible` collapses the bottom
  safe-area padding while the keyboard is visible. Automated verification:
  mobile and UI suites, typecheck, Biome, dependency-cruiser and static web
  build.
- L6 (2026-12-07): Device verification. Pixel_7 (Android 17, Expo Go): the
  composer stays above the QWERTY keyboard, long text scrolls inside the input,
  Send submits with the keyboard open, the player toggle works in both
  positions, and closing the keyboard restores the bottom padding. During this
  pass the route `YStack` was found to overflow on shorter screens, so
  `minH={0}` was added and covered by a structural test. Pixel_Tablet (Android
  15, Expo Go): the composer and padding restore pass; the bottom player is
  covered by Gboard's tablet toolbar/suggestion strip because the IME inset
  reported to the app (440) excludes that strip (visual keyboard 737). The
  stale debug APK crashes on `ExpoImageManipulator`, so testing used Expo Go;
  a fresh dev build is still needed for a standalone check.
- L7 (2026-12-07): Decision on player visibility. Keep the player in flow and
  accept the Gboard tablet overlay: it is IME-specific, the composer and Send
  work, and hiding the player would remove playback controls and conflict with
  the persistent-player invariant. A compact player above the composer while
  typing remains the future design candidate if usage shows the control is
  needed on tablets.
