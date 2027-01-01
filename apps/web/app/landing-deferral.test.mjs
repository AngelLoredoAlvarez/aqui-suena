import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

const { transformLandingHtml } = await import(
  new URL("../../../scripts/defer-landing-hydration.mjs", import.meta.url).href
);

const PAGE = `<html><head><meta charset="utf-8"/><link rel="preload" as="script" href="/_next/static/chunks/b.js"/><script src="/_next/static/chunks/a.js" async=""></script><script src="/_next/static/chunks/b.js" async=""></script><script>self.__next_f.push([1,"payload"])</script><script>(function(){window.__app=1})()</script></head><body><button id="cta">go</button></body></html>`;

function transformed() {
  const result = transformLandingHtml(PAGE);
  const match = /<script>(\(function\(\)\{var srcs=[\s\S]*?)<\/script>/u.exec(result.html);

  if (match?.[1] === undefined) {
    throw new Error("loader script not found in the transformed landing HTML");
  }

  return { html: result.html, loader: match[1] };
}

function createPage(mobile) {
  const { html, loader } = transformed();
  const dom = new JSDOM(html, { url: "https://app.test/", runScripts: "outside-only" });
  const { window } = dom;
  const timers = [];

  window.matchMedia = (query) => ({
    matches: mobile && query.includes("max-width"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
  window.setTimeout = (fn, ms) => {
    timers.push({ fn, ms });
    return timers.length;
  };
  window.eval(loader);

  const scripts = () =>
    Array.from(window.document.querySelectorAll("script[src]")).map((script) =>
      script.getAttribute("src"),
    );

  return { window, document: window.document, timers, scripts };
}

describe("landing hydration deferral loader", () => {
  it("keeps mobile quiet until a gesture and then appends the deferred scripts", () => {
    const { window, document, timers, scripts } = createPage(true);

    expect(scripts()).toEqual([]);
    expect(document.querySelectorAll('script[data-aqui-deferred="1"]')).toHaveLength(1);
    expect(timers[0]?.ms).toBe(5000);

    window.dispatchEvent(new window.Event("pointerdown"));

    expect(scripts()).toEqual(["/_next/static/chunks/a.js", "/_next/static/chunks/b.js"]);
    const inline = Array.from(document.querySelectorAll("script")).filter(
      (script) =>
        script.getAttribute("type") === null && script.textContent?.includes("self.__next_f"),
    );

    expect(inline).toHaveLength(1);
  });

  it("runs the fallback load after five seconds on mobile", () => {
    const { timers, scripts } = createPage(true);

    expect(scripts()).toEqual([]);

    timers[0]?.fn();

    expect(scripts()).toHaveLength(2);
  });

  it("loads on DOMContentLoaded on desktop", () => {
    const { window, scripts } = createPage(false);

    window.document.dispatchEvent(new window.Event("DOMContentLoaded"));

    expect(scripts()).toEqual(["/_next/static/chunks/a.js", "/_next/static/chunks/b.js"]);
  });

  it("holds the first click until hydration and replays it afterwards", () => {
    const { window, document, scripts } = createPage(true);
    const button = document.getElementById("cta");
    const clicks = [];

    button.addEventListener("click", (event) => clicks.push(event.clientX));

    const first = new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      clientX: 123,
      clientY: 45,
    });
    button.dispatchEvent(first);

    expect(first.defaultPrevented).toBe(true);
    expect(clicks).toEqual([]);
    expect(scripts()).toHaveLength(2);

    window.__AQUI_SUENA_HYDRATED__ = true;
    window.dispatchEvent(new window.Event("aqui-suena:hydrated"));

    expect(clicks).toEqual([123]);
  });
});
