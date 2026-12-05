import { computeThumbGeometry } from "@aqui-suena/ui/shared/scrollbar/compute-thumb";
import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, type TamaguiElement, XStack, YStack } from "tamagui";

const HIDE_DELAY_MS = 900;

export function ChipsScroller({ children }: { children: ReactNode }) {
  const thumbRef = useRef<TamaguiElement | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const [offset, setOffset] = useState(0);
  const [visible, setVisible] = useState(false);

  const show = useCallback(() => {
    setVisible(true);

    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current);
    }

    hideTimer.current = setTimeout(() => setVisible(false), HIDE_DELAY_MS);
  }, []);

  useEffect(
    () => () => {
      if (hideTimer.current !== null) {
        clearTimeout(hideTimer.current);
      }
    },
    [],
  );

  const geometry = computeThumbGeometry({ viewport, content, scrollOffset: offset });

  return (
    <YStack
      testID="support-chat-suggestions"
      position="relative"
      width="100%"
      style={{ paddingBottom: 8 }}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => {
          setViewport(event.nativeEvent.layoutMeasurement.width);
          setContent(event.nativeEvent.contentSize.width);
          setOffset(event.nativeEvent.contentOffset.x);
          show();
        }}
        onScrollBeginDrag={show}
        onMomentumScrollEnd={show}
        onContentSizeChange={(width) => setContent(width)}
        onLayout={(event) => setViewport(event.nativeEvent.layout.width)}
      >
        <XStack gap={6}>{children}</XStack>
      </ScrollView>
      <ScrollbarThumb
        testID="support-chat-suggestions-thumb"
        orientation="horizontal"
        geometry={geometry}
        visible={visible && geometry.visible}
        dragging={false}
        thumbRef={thumbRef}
      />
    </YStack>
  );
}
