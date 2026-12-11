// Vitest setup: component tests assume a mobile-first media environment.
// jsdom 31.1+ ships its own matchMedia evaluated against its 1024px default
// viewport, which would flip Tamagui's `md` breakpoint on and render desktop
// layout. Keep an explicit stub so tests stay independent of the jsdom default.
// Guarded: node-environment suites have no window at all.
if (typeof window !== "undefined") {
  const noop = () => {};
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: noop,
      removeListener: noop,
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: () => false,
    }),
  });
}
