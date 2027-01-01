export const EARLY_ADS_KEY = "__AQUI_SUENA_EARLY_ADS__";
export const EARLY_ADS_PRELOAD_MIN_WIDTH = 768;

type EarlyAdsWindow = Window & { [EARLY_ADS_KEY]?: Promise<unknown> };

export function takeEarlyAdsPayload(): Promise<unknown> | null {
  if (typeof window === "undefined") {
    return null;
  }

  const host = window as EarlyAdsWindow;
  const payload = host[EARLY_ADS_KEY] ?? null;

  delete host[EARLY_ADS_KEY];

  return payload;
}

/**
 * Inline bootstrap that starts the carousel request and the first flyer
 * download while the page parses, before the client bundle hydrates.
 */
export function earlyAdsScript(baseUrl: string): string {
  const url = `${baseUrl}/trpc/ads.carousel`;

  return `(function(){try{if(window.location&&window.location.pathname!=="/"){return;}var key=${JSON.stringify(EARLY_ADS_KEY)};var pending=fetch(${JSON.stringify(
    url,
  )},{headers:{accept:"application/json"}}).then(function(response){if(!response.ok){throw new Error("HTTP "+response.status);}return response.json();}).then(function(json){return json&&json.result&&json.result.data;});window[key]=pending;pending.then(function(data){if(!Array.isArray(data)||data.length===0){return;}if(!(typeof window.matchMedia==="function"&&window.matchMedia("(min-width: ${EARLY_ADS_PRELOAD_MIN_WIDTH}px)").matches)){return;}var item=data[0];var src=item&&item.imageUrl;if(typeof src!=="string"||src.length===0){return;}var image=new Image();image.fetchPriority="high";image.src=src;}).catch(function(){});}catch(error){}})();`;
}
