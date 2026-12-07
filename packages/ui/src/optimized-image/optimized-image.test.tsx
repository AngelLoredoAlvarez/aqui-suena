// @vitest-environment jsdom

import { OptimizedImage } from "@aqui-suena/ui/optimized-image/optimized-image";
import { UiProvider } from "@aqui-suena/ui/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

function wrapper({ children }: { children: ReactNode }) {
  return <UiProvider>{children}</UiProvider>;
}

describe("OptimizedImage", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    // @ts-expect-error cleanup
    delete global.IntersectionObserver;
  });

  it("renders the container", () => {
    render(
      <OptimizedImage src="https://example.com/img.png" alt="test" width={100} height={100} />,
      { wrapper },
    );
    expect(screen.getByTestId("optimized-image")).toBeTruthy();
  });

  it("renders the image immediately when priority is set", () => {
    render(
      <OptimizedImage
        src="https://example.com/img.png"
        alt="test"
        width={100}
        height={100}
        priority
      />,
      { wrapper },
    );
    expect(screen.getByAltText("test").getAttribute("src")).toBe("https://example.com/img.png");
  });

  it("marks a priority image as high fetch priority", () => {
    render(
      <OptimizedImage
        src="https://example.com/img.png"
        alt="test"
        width={100}
        height={100}
        priority
      />,
      { wrapper },
    );

    expect(screen.getByAltText("test").getAttribute("fetchpriority")).toBe("high");
  });

  it("does not raise the fetch priority for a lazy image", () => {
    let callback: IntersectionObserverCallback | null = null;
    class FakeIO {
      constructor(next: IntersectionObserverCallback) {
        callback = next;
      }
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    // @ts-expect-error jsdom
    global.IntersectionObserver = FakeIO;

    render(
      <OptimizedImage src="https://example.com/img.png" alt="test" width={100} height={100} />,
      { wrapper },
    );

    act(() => {
      callback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    expect(screen.getByAltText("test").getAttribute("fetchpriority")).toBeNull();
  });

  it("keeps the object position on the rendered image", () => {
    render(
      <OptimizedImage
        src="https://example.com/img.png"
        alt="test"
        width={100}
        height={100}
        priority
        objectPosition="center top"
      />,
      { wrapper },
    );

    const img = screen.getByAltText("test") as HTMLImageElement;

    expect(img.style.objectPosition).toBe("center top");
    expect(img.getAttribute("cachekey")).toBeNull();
  });

  it("renders error fallback on onError", () => {
    render(
      <OptimizedImage
        src="https://example.com/broken.png"
        alt="test"
        width={100}
        height={100}
        priority
      />,
      { wrapper },
    );
    fireEvent.error(screen.getByAltText("test"));
    expect(screen.getByTestId("optimized-image-error")).toBeTruthy();
    expect(screen.queryByAltText("test")).toBeNull();
  });

  it("reveals an image that settled before hydration attached the listener", () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(1200);

    render(
      <OptimizedImage
        src="https://example.com/cached.png"
        alt="test"
        width={100}
        height={100}
        priority
      />,
      { wrapper },
    );

    const img = screen.getByAltText("test") as HTMLImageElement;

    expect(getComputedStyle(img).opacity).toBe("1");
  });

  it("renders the error fallback when the image settled broken before hydration", () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);

    render(
      <OptimizedImage
        src="https://example.com/cached-broken.png"
        alt="test"
        width={100}
        height={100}
        priority
      />,
      { wrapper },
    );

    expect(screen.getByTestId("optimized-image-error")).toBeTruthy();
    expect(screen.queryByAltText("test")).toBeNull();
  });

  it("lazy-loads: renders img only after intersection", () => {
    let cb: IntersectionObserverCallback | null = null;
    class FakeIO {
      constructor(callback: IntersectionObserverCallback) {
        cb = callback;
      }
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    // @ts-expect-error jsdom
    global.IntersectionObserver = FakeIO;

    render(
      <OptimizedImage src="https://example.com/img.png" alt="test" width={100} height={100} />,
      { wrapper },
    );
    expect(screen.queryByAltText("test")).toBeNull();

    act(() => {
      cb?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(screen.getByAltText("test")).toBeTruthy();
  });
});
