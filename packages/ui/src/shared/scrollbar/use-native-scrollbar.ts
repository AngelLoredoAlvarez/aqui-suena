import {
  computeThumbGeometry,
  type ThumbGeometry,
} from "@aqui-suena/ui/shared/scrollbar/compute-thumb";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { TamaguiElement } from "tamagui";

const HIDE_DELAY_MS = 900;

export function useNativeScrollbar({ enabled = true }: { enabled?: boolean } = {}) {
  const thumbRef = useRef<TamaguiElement | null>(null);
  const metrics = useRef({ viewport: 0, content: 0, scrollOffset: 0 });
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [visible, setVisible] = useState(false);
  const [geometry, setGeometry] = useState<ThumbGeometry>({
    offset: 0,
    size: 0,
    visible: false,
  });

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  const update = useCallback(
    (show: boolean) => {
      if (!enabled) {
        return;
      }

      const next = computeThumbGeometry(metrics.current);

      setGeometry(next);

      if (!next.visible) {
        clearHideTimer();
        setVisible(false);
        return;
      }

      if (!show) {
        return;
      }

      setVisible(true);
      clearHideTimer();
      hideTimer.current = setTimeout(() => {
        setVisible(false);
        hideTimer.current = null;
      }, HIDE_DELAY_MS);
    },
    [clearHideTimer, enabled],
  );

  useEffect(() => clearHideTimer, [clearHideTimer]);

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      metrics.current.viewport = event.nativeEvent.layout.height;
      update(false);
    },
    [update],
  );

  const onContentSizeChange = useCallback(
    (_width: number, height: number) => {
      metrics.current.content = height;
      update(false);
    },
    [update],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      metrics.current.viewport = event.nativeEvent.layoutMeasurement.height;
      metrics.current.content = event.nativeEvent.contentSize.height;
      metrics.current.scrollOffset = event.nativeEvent.contentOffset.y;
      update(true);
    },
    [update],
  );

  return {
    geometry,
    visible: visible && geometry.visible,
    dragging: false,
    thumbRef: thumbRef as RefObject<TamaguiElement | null>,
    handlers: { onLayout, onContentSizeChange, onScroll },
  };
}
