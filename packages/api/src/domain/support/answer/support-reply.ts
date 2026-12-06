import type { SupportLocale } from "@aqui-suena/api/domain/support/answer/support-locale";

const VOSEO_FORMS: Readonly<Record<string, string>> = {
  podés: "puedes",
  querés: "quieres",
  tenés: "tienes",
  sos: "eres",
  andá: "ve",
  mirá: "mira",
  decime: "dime",
  contame: "cuéntame",
  sabés: "sabes",
  hacé: "haz",
  poné: "pon",
  elegí: "elige",
  pedí: "pide",
  buscá: "busca",
  llamá: "llama",
  escribí: "escribe",
  vos: "tú",
  vosotros: "ustedes",
  ordenador: "computadora",
  móvil: "celular",
  conducir: "manejar",
  coger: "tomar",
  usáis: "usan",
  tenéis: "tienen",
  podéis: "pueden",
  queréis: "quieren",
  sabéis: "saben",
  hacéis: "hacen",
  sois: "son",
  vais: "van",
  estáis: "están",
  habéis: "han",
};

const PHRASE_REPLACEMENTS: readonly { readonly pattern: RegExp; readonly replacement: string }[] = [
  { pattern: /(?<![\p{L}\p{N}])el ordenador(?![\p{L}\p{N}])/giu, replacement: "la computadora" },
  { pattern: /(?<![\p{L}\p{N}])un ordenador(?![\p{L}\p{N}])/giu, replacement: "una computadora" },
];

const VOSEO_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(${Object.keys(VOSEO_FORMS).join("|")})(?![\\p{L}\\p{N}])`,
  "giu",
);

const APP_NAME_PATTERN = /(?<![\p{L}\p{N}])aquí suena(?![\p{L}\p{N}])/giu;

const META_EVIDENCE_NOUN =
  "(?:la|el|los|las|the)?\\s*(?:available\\s+)?(?:evidencia|información|informacion|datos|evidence|information|data)(?:\\s+disponibles?)?";

const META_EVIDENCE_LEAD_PATTERN = new RegExp(
  `(^|[.!?]\\s+)(?:según|segun|de acuerdo con|de acuerdo a|con base en|en base a|conforme a|according to|based on|as per)\\s+${META_EVIDENCE_NOUN}\\s*(?:[,:;]\\s*|[.!?](?=\\s|$)\\s*|$)`,
  "giu",
);

const META_EVIDENCE_INLINE_PATTERN = new RegExp(
  `,\\s*(?:según|segun|de acuerdo con|de acuerdo a|con base en|en base a|conforme a|according to|based on|as per)\\s+${META_EVIDENCE_NOUN}\\s*(?=[,.;!?]|$)`,
  "giu",
);

const META_EVIDENCE_MARKER = "\u0000";

function stripMetaEvidence(value: string): string {
  const stripped = value
    .replace(
      META_EVIDENCE_LEAD_PATTERN,
      (_match, boundary: string) => `${boundary}${META_EVIDENCE_MARKER}`,
    )
    .replace(META_EVIDENCE_INLINE_PATTERN, "");

  const capitalized = stripped.replace(
    new RegExp(`${META_EVIDENCE_MARKER}(.)`, "gu"),
    (_match, next: string) => next.toUpperCase(),
  );

  return capitalized.replaceAll(META_EVIDENCE_MARKER, "").replace(/[ \t]{2,}/g, " ");
}

const MARKDOWN_LINK_PATTERN = /\[([^\]]+)\]\(\s*(?:https?:\/\/|www\.)[^)]*\)/giu;

const URL_PATTERN = /(?:https?:\/\/|www\.)[^\s<>()[\]]*[^\s<>()[\].,;:!?]/giu;

function stripUrls(value: string): string {
  return value
    .replace(MARKDOWN_LINK_PATTERN, "$1")
    .replace(URL_PATTERN, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .trim();
}

const EXPLICIT_APP_NAME_PATTERNS = [
  /\bcomo se llama (la app|la aplicacion|la aplicación)\b/u,
  /\bcual es el nombre de (la app|la aplicacion|la aplicación)\b/u,
  /\bnombre de (la app|la aplicacion|la aplicación)\b/u,
  /\bque es (esta app|la app|esta aplicacion|la aplicacion|esta aplicación|la aplicación)\b/u,
  /\bque es aqui suena\b/u,
];

function normalizeForPhrases(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function isExplicitAppNameQuestion(message: string): boolean {
  const normalized = normalizeForPhrases(message);

  return EXPLICIT_APP_NAME_PATTERNS.some((pattern) => pattern.test(normalized));
}

function matchCase(source: string, replacement: string): string {
  if (source.length === 0 || replacement.length === 0) {
    return replacement;
  }

  return source[0] === source[0]?.toUpperCase()
    ? `${replacement[0]?.toUpperCase() ?? ""}${replacement.slice(1)}`
    : replacement;
}

export type SanitizeSupportReplyOptions = {
  readonly allowAppName?: boolean;
  readonly locale?: SupportLocale;
};

export function sanitizeSupportReply(
  reply: string,
  options: SanitizeSupportReplyOptions = {},
): string {
  const withoutUrls = stripUrls(reply);

  const withPhrases = PHRASE_REPLACEMENTS.reduce(
    (text, entry) => text.replace(entry.pattern, (match) => matchCase(match, entry.replacement)),
    withoutUrls,
  );

  const withoutMeta = stripMetaEvidence(withPhrases);
  const cleaned = withoutMeta.trim().length === 0 ? withPhrases : withoutMeta;

  const replacedLanguage = cleaned.replace(VOSEO_PATTERN, (match) => {
    const replacement = VOSEO_FORMS[match.toLowerCase()];

    return replacement === undefined ? match : matchCase(match, replacement);
  });

  const appName = options.locale === "en" ? "the app" : "la app";
  let keptAppName = false;

  return replacedLanguage.replace(APP_NAME_PATTERN, (match) => {
    if (options.allowAppName === true && !keptAppName) {
      keptAppName = true;

      return match;
    }

    return appName;
  });
}
