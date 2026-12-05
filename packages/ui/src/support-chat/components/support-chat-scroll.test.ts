import { scrollChatToEnd } from "@aqui-suena/ui/support-chat/components/support-chat-scroll";
import { describe, expect, it, vi } from "vitest";

describe("scrollChatToEnd", () => {
  it("uses the native scrollToEnd when available", () => {
    const scrollToEnd = vi.fn();

    scrollChatToEnd({ scrollToEnd });

    expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
  });

  it("scrolls the web scrollable node to the bottom", () => {
    const node = {
      scrollHeight: 640,
      scrollTop: 0,
      addEventListener: () => {},
    };

    scrollChatToEnd(node);

    expect(node.scrollTop).toBe(640);
  });

  it("uses the inner scrollable node exposed by the ref", () => {
    const inner = { scrollHeight: 480, scrollTop: 0, addEventListener: () => {} };

    scrollChatToEnd({ getScrollableNode: () => inner });

    expect(inner.scrollTop).toBe(480);
  });

  it("ignores a missing node", () => {
    expect(() => scrollChatToEnd(null)).not.toThrow();
  });
});
