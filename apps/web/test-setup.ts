// Vitest setup shared by every web suite. jsdom files render React roots
// directly, so they need the act environment flag; Tamagui resolves its
// breakpoints through matchMedia, which jsdom 31 evaluates against a 1024px
// viewport and would flip the tablet layout on. Guarded: node-environment
// suites have no window at all.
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
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
}
