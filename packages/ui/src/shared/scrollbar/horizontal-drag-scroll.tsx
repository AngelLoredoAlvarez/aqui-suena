import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useDragScroll } from "@aqui-suena/ui/shared/scrollbar/use-drag-scroll";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { type ReactNode, useRef } from "react";
import { type GetRef, ScrollView, type TamaguiElement, XStack, YStack } from "tamagui";

type ScrollViewElement = GetRef<typeof ScrollView>;

export function HorizontalDragScroll({
  children,
  areaTestID,
  scrollTestID,
  thumbTestID,
  gap = 8,
}: {
  children: ReactNode;
  areaTestID: string;
  scrollTestID: string;
  thumbTestID: string;
  gap?: number;
}) {
  const scrollRef = useRef<ScrollViewElement>(null);
  const hoverRef = useRef<TamaguiElement>(null);

  const scrollbar = useHoverScrollbar({
    scrollRef,
    hoverRef,
    orientation: "horizontal",
  });

  const drag = useDragScroll({ axis: "horizontal" });

  return (
    <YStack
      ref={hoverRef}
      testID={areaTestID}
      position="relative"
      width="100%"
      style={{ paddingBottom: 8 }}
    >
      <ScrollView
        ref={(node) => {
          scrollRef.current = node;
          drag.scrollRef.current = node;
        }}
        testID={scrollTestID}
        className="hide-native-scrollbar"
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        width="100%"
        {...drag.handlers}
      >
        <XStack gap={gap}>{children}</XStack>
      </ScrollView>
      <ScrollbarThumb
        testID={thumbTestID}
        orientation="horizontal"
        geometry={scrollbar.geometry}
        visible={scrollbar.visible || drag.dragging}
        dragging={scrollbar.dragging}
        thumbRef={scrollbar.thumbRef}
      />
    </YStack>
  );
}
