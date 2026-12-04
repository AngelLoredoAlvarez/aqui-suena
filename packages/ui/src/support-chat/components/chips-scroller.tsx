import { HorizontalDragScroll } from "@aqui-suena/ui/shared/scrollbar/horizontal-drag-scroll";
import type { ReactNode } from "react";

export function ChipsScroller({ children }: { children: ReactNode }) {
  return (
    <HorizontalDragScroll
      areaTestID="support-chat-suggestions"
      scrollTestID="support-chat-suggestions-scroll"
      thumbTestID="support-chat-suggestions-thumb"
      gap={6}
    >
      {children}
    </HorizontalDragScroll>
  );
}
