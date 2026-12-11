import { ScrollbarThumb } from "@aqui-suena/ui/shared/scrollbar/scrollbar-thumb";
import { useHoverScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";
import { useNativeScrollbar } from "@aqui-suena/ui/shared/scrollbar/use-native-scrollbar";
import { type ReactNode, useRef } from "react";
import { type GetRef, isWeb, ScrollView, type TamaguiElement, YStack } from "tamagui";

export function AuthScrollView({ testID, children }: { testID: string; children: ReactNode }) {
  const scrollRef = useRef<GetRef<typeof ScrollView>>(null);
  const hoverRef = useRef<TamaguiElement>(null);

  const webScrollbar = useHoverScrollbar({
    scrollRef,
    hoverRef,
    orientation: "vertical",
    enabled: isWeb,
  });

  const nativeScrollbar = useNativeScrollbar({ enabled: !isWeb });
  const scrollbar = isWeb ? webScrollbar : nativeScrollbar;

  return (
    <YStack ref={hoverRef} testID={testID} flex={1} minH={0} width="100%" position="relative">
      <ScrollView
        ref={scrollRef}
        testID={`${testID}-viewport`}
        flex={1}
        minH={0}
        width="100%"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        {...(isWeb ? {} : nativeScrollbar.handlers)}
      >
        <YStack width="100%" grow={1}>
          {children}
        </YStack>
      </ScrollView>
      <ScrollbarThumb
        testID={`${testID}-thumb`}
        orientation="vertical"
        geometry={scrollbar.geometry}
        visible={scrollbar.visible}
        dragging={scrollbar.dragging}
        thumbRef={scrollbar.thumbRef}
      />
    </YStack>
  );
}
