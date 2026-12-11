# SPEC: Native keyboard handling

## Status

Implemented on 2026-12-07. The native assistant route wraps its safe-area
content in `KeyboardAvoidingView` with `behavior="padding"` (disabled on web),
the chat log uses `keyboardShouldPersistTaps="handled"`, and the bottom
safe-area padding collapses while the keyboard is visible to avoid a double gap.
Pixel_7 (Android 17) device verification passed. Pixel_Tablet composer passed,
but Gboard's tablet toolbar strip covers the bottom player because the reported
IME inset excludes it; the product decision keeps the player in flow and accepts
that IME limitation. iOS remains pending.

This spec covers keeping native text
inputs visible above the Android and iOS software keyboard.

## Goal

When a native input receives focus, the input and the text being typed stay
visible above the keyboard. The assistant composer must remain usable, the chat
log must shrink or scroll instead of hiding the composer, and tapping send must
work while the keyboard is open.

## Current state

Before this change:

- `apps/mobile/app/assistant.tsx` rendered `SupportChatScreen` inside a
  safe-area `YStack`; there was no `KeyboardAvoidingView`.
- `SupportChatScreen` placed the search field, chat log and composer in a
  full-height flex column. The composer ended up behind the keyboard.
- `AndroidManifest.xml` uses `adjustResize`, but Expo runs Android
  edge-to-edge, so the window no longer resizes for the keyboard.
- `app.json` did not set `android.softwareKeyboardLayoutMode`; the Expo default
  is `resize`.
- The report form has no text input. The search field is at the top of the
  assistant screen and is not covered by the keyboard.

## Scope

- Native Android and iOS.
- The assistant chat composer and any native text input rendered in the same
  full-height layout.
- The existing player, chat scrollbar, link cards, report route and search
  behavior.
- Web behavior is unchanged.

## Non-goals

- No redesign of the assistant screen.
- No new input, menu or navigation control.
- No custom keyboard implementation.
- No migration to a third-party keyboard library in v1.
- No change to web inputs.

## Decision

Use React Native's built-in `KeyboardAvoidingView` with `behavior="padding"` on
both platforms, as recommended by the Expo keyboard-handling guide:
https://docs.expo.dev/guides/keyboard-handling/

- On Android edge-to-edge, the window does not resize, so `adjustResize` alone
  is insufficient.
- `behavior="padding"` adds the keyboard height as padding and keeps the
  composer above it.
- `android.softwareKeyboardLayoutMode` stays `"resize"` (the default) and must
  not be `"pan"`; `pan` plus padding lifts the input twice.
- No third-party keyboard library is required for v1. If the built-in view
  proves unreliable on a target device, `react-native-keyboard-controller` can
  be evaluated separately.

## Layout contract

The keyboard-avoiding wrapper is placed at the native assistant route, around
the safe-area content:

```tsx
<KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
  <YStack flex={1} minH={0} bg="bg" pt={mobileScreenTopPadding(insets.top, false)} pb={insets.bottom + 16}>
    <SupportChatScreen ... />
  </YStack>
</KeyboardAvoidingView>
```

Rules:

- The wrapper owns the keyboard offset; `keyboardVerticalOffset` is `0` while
  the native stack header is hidden.
- The shared app header renders on `/assistant` and owns the safe-area top
  inset; the route keeps the designed 8 px top padding
  (`mobileScreenTopPadding(insets.top, false)`).
- The route `YStack` sets `minH={0}` so the flex column can shrink; without it
  the content overflows under the keyboard on shorter screens.
- If a navigation header is introduced later, pass `useHeaderHeight()` as
  `keyboardVerticalOffset`.
- The chat log keeps `flex: 1` and `minH: 0`, so it shrinks before the composer.
- The composer and player remain in normal flow; they must not be absolutely
  positioned over the keyboard.
- The player stays visible while the keyboard is open if the remaining height
  allows it. If space is insufficient, the chat log shrinks first. Hiding the
  player while typing is a separate design decision.
- `ScrollView` uses `keyboardShouldPersistTaps="handled"` so a tap on Send is
  delivered while the keyboard is open.
- KAV handles the inset; do not also enable automatic keyboard insets on the
  chat scroll view.
- The bottom safe-area padding collapses while the keyboard is visible
  (`useKeyboardVisible`, `apps/mobile/lib/use-keyboard-visible.ts`) and is
  restored when it hides, so the composer sits directly above the keyboard
  without a double gap.
- The player position toggle and the 12 px player frame must keep working with
  the keyboard open and closed.

## Acceptance criteria

- On Android, focusing the assistant composer and typing a long message keeps
  the composer and the caret visible above the keyboard.
- On iOS, the same behavior holds without double padding.
- Tapping Send while the keyboard is open submits the message.
- The chat log remains scrollable and the newest message stays reachable.
- The player remains correctly framed, with its position toggle working in both
  positions while the keyboard is open and closed.
- The native scrollbar still appears while scrolling the chat.
- Web is unchanged.
- The full test suite, typecheck, Biome, dependency-cruiser and the static web
  build pass.

## Verification matrix

| Surface                  | Android                                                   | iOS                               |
| ------------------------ | --------------------------------------------------------- | --------------------------------- |
| Assistant composer       | Emulator/device: type long text, check caret and composer | Device or simulator, if available |
| Send while keyboard open | Tap Send with keyboard visible                            | Same                              |
| Chat log                 | Scroll while keyboard open                                | Same                              |
| Player                   | Both positions, keyboard open/closed                      | Same                              |
| Search field             | Focus and type; stays at top                              | Same                              |
| Web                      | No regression                                             | No regression                     |

## Known limitations

- Gboard on tablets reports an IME inset that excludes its floating
  toolbar/suggestion strip, so the bottom player can sit under that strip while
  the keyboard is open. The composer, caret and Send stay usable, and the player
  returns when the keyboard closes. The app does not add extra padding to
  compensate: it is IME-specific and would regress keyboards that report the
  full inset.

## Open decisions

1. Resolved (2026-12-07): the player stays in flow and the chat log shrinks
   first; no extra padding compensates for IME overlays. On tablets, hiding the
   player while typing would conflict with the persistent-player invariant and
   remove playback controls exactly while composing. If usage shows the control
   is needed on tablets, the candidate is a compact player bar above the
   composer while the keyboard is open; that is a design change, not part of
   this fix.
2. Whether to adopt `react-native-keyboard-controller` later for interactive
   dismissal or more precise insets.
3. Whether other future native forms should reuse a shared
   `KeyboardAvoidingScreen` wrapper or place `KeyboardAvoidingView` per route.
