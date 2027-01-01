// @vitest-environment jsdom

import { useKeyboardVisible } from "@aqui-suena/mobile/lib/use-keyboard-visible";
import { act, cleanup, renderHook } from "@testing-library/react";
import { Keyboard, Platform } from "react-native";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);

const emitKeyboard = (event: string): void => {
  (Keyboard as unknown as { emit: (name: string) => void }).emit(event);
};

const listenerCount = (event: string): number =>
  (Keyboard as unknown as { listenerCount: (name: string) => number }).listenerCount(event);

describe("useKeyboardVisible", () => {
  it("tracks the software keyboard visibility", () => {
    const { result } = renderHook(() => useKeyboardVisible());

    expect(result.current).toBe(false);

    act(() => emitKeyboard("keyboardWillShow"));

    expect(result.current).toBe(true);

    act(() => emitKeyboard("keyboardWillHide"));

    expect(result.current).toBe(false);
  });

  it("removes its listeners on unmount", () => {
    const { unmount } = renderHook(() => useKeyboardVisible());

    expect(listenerCount("keyboardWillShow")).toBe(1);
    expect(listenerCount("keyboardWillHide")).toBe(1);

    unmount();

    expect(listenerCount("keyboardWillShow")).toBe(0);
    expect(listenerCount("keyboardWillHide")).toBe(0);
  });

  it("uses the did-show and did-hide events outside iOS", () => {
    const original = Platform.OS;
    (Platform as unknown as { OS: string }).OS = "android";

    try {
      const { result, unmount } = renderHook(() => useKeyboardVisible());

      act(() => emitKeyboard("keyboardDidShow"));
      expect(result.current).toBe(true);

      act(() => emitKeyboard("keyboardDidHide"));
      expect(result.current).toBe(false);

      unmount();
    } finally {
      (Platform as unknown as { OS: string }).OS = original;
    }
  });
});
