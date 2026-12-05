import { asDomElement } from "@aqui-suena/ui/shared/scrollbar/use-hover-scrollbar";

type ScrollToEndNode = {
  scrollToEnd?: (options?: { animated?: boolean }) => void;
};

export function scrollChatToEnd(node: unknown): void {
  if (node === null || node === undefined) {
    return;
  }

  const scrollable = node as ScrollToEndNode;

  if (typeof scrollable.scrollToEnd === "function") {
    scrollable.scrollToEnd({ animated: true });

    return;
  }

  const dom = asDomElement(node);

  if (dom !== null) {
    dom.scrollTop = dom.scrollHeight;
  }
}
