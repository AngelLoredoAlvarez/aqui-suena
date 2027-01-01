import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultIndexPath = path.join(repoRoot, "apps/web/out/index.html");
const defaultManifestPath = path.join(repoRoot, "apps/web/.landing-preview.json");

export const LANDING_DEFER_FALLBACK_MS = 5000;
export const LANDING_MOBILE_MAX_WIDTH = 767;

const EXTERNAL_SCRIPT = /<script\b([^>]*\bsrc="([^"]+)"[^>]*)><\/script>/gu;
const NEXT_SCRIPT_SRC = /<script\b[^>]*\bsrc="\/_next\/static\//u;
const INLINE_SCRIPT = /<script([^>]*)>([\s\S]*?)<\/script>/gu;
const SCRIPT_PRELOAD = /<link\b[^>]*\bas="script"[^>]*>/gu;
function loaderScript(srcs, fallbackMs, mobileMaxWidth) {
  return `<script>(function(){var srcs=${JSON.stringify(srcs)};var fallbackMs=${fallbackMs};var events=["pointerdown","keydown","touchstart","wheel"];var loaded=false;var hydrated=false;var pending=null;var timer=null;function removeGestureListeners(){if(timer!==null){clearTimeout(timer);timer=null;}for(var i=0;i<events.length;i+=1){window.removeEventListener(events[i],onGesture,true);}}function runDeferredInline(){var scripts=document.querySelectorAll('script[data-aqui-deferred="1"]');for(var i=0;i<scripts.length;i+=1){var inline=document.createElement("script");inline.textContent=scripts[i].textContent||"";document.head.appendChild(inline);}}function load(){if(loaded){return;}loaded=true;removeGestureListeners();runDeferredInline();for(var i=0;i<srcs.length;i+=1){var script=document.createElement("script");script.src=srcs[i];script.async=true;document.head.appendChild(script);}}function onGesture(){load();}function addGestureListeners(){for(var i=0;i<events.length;i+=1){window.addEventListener(events[i],onGesture,{capture:true,passive:true});}}function flushPending(){if(pending===null){return;}var entry=pending;pending=null;var target=null;if(entry.target&&entry.target.isConnected){target=entry.target;}else if(typeof document.elementFromPoint==="function"){target=document.elementFromPoint(entry.x,entry.y);}if(target){try{target.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,clientX:entry.x,clientY:entry.y}));}catch(error){}}}function onHydrated(){hydrated=true;document.removeEventListener("click",onClick,true);flushPending();}function onClick(event){if(hydrated){return;}if(!loaded){load();}event.preventDefault();event.stopPropagation();if(pending===null){pending={target:event.target,x:event.clientX||0,y:event.clientY||0};}}window.addEventListener("aqui-suena:hydrated",onHydrated);document.addEventListener("click",onClick,true);if(window.__AQUI_SUENA_HYDRATED__){onHydrated();}var mobile=typeof window.matchMedia==="function"&&window.matchMedia("(max-width: ${mobileMaxWidth}px)").matches;if(mobile){addGestureListeners();timer=setTimeout(load,fallbackMs);}else if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",load,{once:true});}else{load();}})();</script>`;
}

function deferInlineNextScripts(html) {
  return html.replace(INLINE_SCRIPT, (match, attributes, body) => {
    if (/\bsrc=/u.test(attributes) || /type=/u.test(attributes)) {
      return match;
    }

    if (!body.includes("self.__next_f") && !body.includes("TURBOPACK")) {
      return match;
    }

    return `<script type="text/plain" data-aqui-deferred="1"${attributes}>${body}</script>`;
  });
}

export function transformLandingHtml(
  html,
  { fallbackMs = LANDING_DEFER_FALLBACK_MS, mobileMaxWidth = LANDING_MOBILE_MAX_WIDTH } = {},
) {
  const srcs = [];
  const srcSet = new Set();

  const stripped = html.replace(EXTERNAL_SCRIPT, (match, attributes, src) => {
    if (/\bnoModule\b/iu.test(attributes)) {
      return match;
    }

    if (!src.startsWith("/_next/static/")) {
      return match;
    }

    srcs.push(src);
    srcSet.add(src);
    return "";
  });

  if (srcs.length === 0) {
    return { html, scripts: [] };
  }

  const withoutPreloads = stripped.replace(SCRIPT_PRELOAD, (tag) => {
    const href = /\bhref="([^"]+)"/u.exec(tag)?.[1];
    return href !== undefined && srcSet.has(href) ? "" : tag;
  });

  const withDeferredInline = deferInlineNextScripts(withoutPreloads);

  const marker = "</head>";
  const injection = loaderScript(srcs, fallbackMs, mobileMaxWidth);
  const index = withDeferredInline.indexOf(marker);

  if (index === -1) {
    return { html, scripts: [] };
  }

  return {
    html: `${withDeferredInline.slice(0, index)}${injection}${withDeferredInline.slice(index)}`,
    scripts: srcs,
  };
}

export function applyLandingHydrationDeferral({
  env = process.env,
  indexPath = defaultIndexPath,
  manifestPath = defaultManifestPath,
} = {}) {
  if (env.STATIC_EXPORT !== "1" || !existsSync(indexPath)) {
    return { status: "skipped", scripts: [] };
  }

  if (!existsSync(manifestPath)) {
    throw new Error(
      "landing hydration deferral needs the landing preview manifest: build the static export with NEXT_PUBLIC_API_BASE_URL set so the preview step writes it",
    );
  }

  const html = readFileSync(indexPath, "utf8");
  const result = transformLandingHtml(html);

  if (result.scripts.length === 0) {
    if (NEXT_SCRIPT_SRC.test(html)) {
      throw new Error(
        "landing hydration deferral found Next script tags but deferred none: verify the static export script markup",
      );
    }

    return { status: "skipped", scripts: [] };
  }

  writeFileSync(indexPath, result.html);

  return { status: "deferred", scripts: result.scripts };
}

function isInvokedDirectly() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  const result = applyLandingHydrationDeferral();

  if (result.status === "deferred") {
    console.log(
      `deferred ${result.scripts.length} landing scripts for mobile interaction hydration`,
    );
  }
}
